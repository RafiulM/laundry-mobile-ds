import { describe, expect, it } from "vitest";
import request from "supertest";
import { createApp } from "../app";
import { auth } from "../lib/auth";
import { agent, originHeader, setRole, signUp } from "./helpers";

const app = createApp();

async function ownerAgent() {
  const client = agent(app);
  const email = await signUp(client, "Test Owner");
  await setRole(email, "owner");
  return client;
}

async function staffAgent() {
  const client = agent(app);
  await signUp(client, "Test Staff");
  return client;
}

async function seedBasics(owner: ReturnType<typeof agent>) {
  const service = await owner
    .post("/api/services")
    .set(originHeader)
    .send({
      name: `Cuci Kering ${Math.random().toString(36).slice(2, 7)}`,
      unit: "kg",
      pricePerUnit: 8000,
      estimatedDays: 2,
      isExpress: false,
      isActive: true,
    });
  expect(service.status).toBe(201);
  const customer = await owner.post("/api/customers").set(originHeader).send({
    name: "Pelanggan Uji",
    phone: "081200001111",
    address: "Jl. Uji",
    notes: "",
  });
  expect(customer.status).toBe(201);
  return { service: service.body.data, customer: customer.body.data };
}

describe("Laundry API", () => {
  it("trusts the Expo Go origin so the app can call a deployed API", async () => {
    const context = await auth.$context;
    expect(
      context.isTrustedOrigin("exp://192.168.1.20:8081", {
        allowRelativePaths: false,
      }),
    ).toBe(true);
    expect(
      context.isTrustedOrigin("exp://187.77.114.60:8081", {
        allowRelativePaths: false,
      }),
    ).toBe(true);
    expect(
      context.isTrustedOrigin("https://evil.example", {
        allowRelativePaths: false,
      }),
    ).toBe(false);
  });

  it("requires a session for every app endpoint", async () => {
    expect((await request(app).get("/api/orders")).status).toBe(401);
    expect((await request(app).get("/api/customers")).status).toBe(401);
    expect((await request(app).get("/api/services")).status).toBe(401);
    expect((await request(app).get("/api/dashboard")).status).toBe(401);
  });

  it("limits owner-only endpoints and requires a trusted origin on mutations", async () => {
    const owner = await ownerAgent();
    const staff = await staffAgent();
    const { customer } = await seedBasics(owner);

    expect((await staff.get("/api/dashboard").set(originHeader)).status).toBe(
      403,
    );
    expect((await staff.get("/api/reports").set(originHeader)).status).toBe(
      403,
    );
    expect((await staff.get("/api/users").set(originHeader)).status).toBe(403);
    expect(
      (
        await staff
          .patch("/api/settings")
          .set(originHeader)
          .send({ outletName: "Tidak Boleh" })
      ).status,
    ).toBe(403);
    expect(
      (
        await staff.post("/api/services").set(originHeader).send({
          name: "Tidak Boleh",
          unit: "kg",
          pricePerUnit: 1,
          estimatedDays: 1,
        })
      ).status,
    ).toBe(403);

    // The session cookie is valid, but a mutation without expo-origin is refused.
    const missingOrigin = await staff
      .post("/api/customers")
      .send({ name: "Tanpa Origin", phone: "081299990000" });
    expect(missingOrigin.status).toBe(403);
    expect(customer.name).toBe("Pelanggan Uji");
  });

  it("computes totals on the server, records staged payments, and follows the status flow", async () => {
    const owner = await ownerAgent();
    const staff = await staffAgent();
    const { service, customer } = await seedBasics(owner);

    const created = await staff
      .post("/api/orders")
      .set(originHeader)
      .send({
        customerId: customer.id,
        items: [{ serviceId: service.id, quantity: 2.5 }],
        discount: 1000,
        notes: "Tes order",
      });
    expect(created.status).toBe(201);
    const order = created.body.data;
    expect(order.subtotal).toBe(20000);
    expect(order.discount).toBe(1000);
    expect(order.totalAmount).toBe(19000);
    expect(order.paymentStatus).toBe("unpaid");
    expect(order.status).toBe("received");
    expect(order.statusLogs).toHaveLength(1);

    const partial = await staff
      .post(`/api/orders/${order.id}/payments`)
      .set(originHeader)
      .send({ amount: 9000, method: "cash" });
    expect(partial.status).toBe(201);
    expect(partial.body.data.paymentStatus).toBe("partial");
    expect(partial.body.data.remainingAmount).toBe(10000);

    const overpay = await staff
      .post(`/api/orders/${order.id}/payments`)
      .set(originHeader)
      .send({ amount: 11000, method: "cash" });
    expect(overpay.status).toBe(422);
    expect(overpay.body.error.code).toBe("OVERPAYMENT");

    for (const status of ["washing", "ironing", "ready"]) {
      const moved = await staff
        .patch(`/api/orders/${order.id}/status`)
        .set(originHeader)
        .send({ status });
      expect(moved.status).toBe(200);
      expect(moved.body.data.status).toBe(status);
    }
    const logs = await staff.get(`/api/orders/${order.id}`).set(originHeader);
    expect(logs.body.data.statusLogs).toHaveLength(4);
    expect(logs.body.data.statusLogs[3].changedBy).toBeTruthy();

    const invalid = await staff
      .patch(`/api/orders/${order.id}/status`)
      .set(originHeader)
      .send({ status: "received" });
    expect(invalid.status).toBe(422);

    const receipt = await staff
      .get(`/api/orders/${order.id}/receipt`)
      .set(originHeader);
    expect(receipt.status).toBe(200);
    expect(receipt.body.data.text).toContain(order.orderCode);
    expect(receipt.body.data.text).toContain("Rp 19.000");
    expect(receipt.body.data.whatsappUrl).toMatch(/^https:\/\/wa\.me\/62/);

    const paid = await staff
      .post(`/api/orders/${order.id}/payments`)
      .set(originHeader)
      .send({ amount: 10000, method: "transfer" });
    expect(paid.status).toBe(201);
    expect(paid.body.data.paymentStatus).toBe("paid");
    expect(paid.body.data.remainingAmount).toBe(0);

    const pickedUp = await staff
      .patch(`/api/orders/${order.id}/status`)
      .set(originHeader)
      .send({ status: "picked_up" });
    expect(pickedUp.status).toBe(200);
    expect(pickedUp.body.data.pickedUpAt).toEqual(expect.any(String));
  });

  it("lets an owner create and deactivate staff accounts, and blocks inactive logins", async () => {
    const owner = await ownerAgent();
    const email = `staff-${Date.now()}-${Math.floor(Math.random() * 1000)}@example.com`;
    const created = await owner.post("/api/users").set(originHeader).send({
      name: "Karyawan Baru",
      email,
      phone: "0812-7777-0000",
      password: "Staff-baru-123!",
      role: "staff",
    });
    expect(created.status).toBe(201);
    expect(created.body.data.role).toBe("staff");
    expect(created.body.data.isActive).toBe(true);

    const staffLogin = agent(app);
    const login = await staffLogin
      .post("/api/auth/sign-in/email")
      .set(originHeader)
      .send({ email, password: "Staff-baru-123!" });
    expect(login.status).toBe(200);
    expect((await staffLogin.get("/api/orders").set(originHeader)).status).toBe(
      200,
    );

    const deactivated = await owner
      .patch(`/api/users/${created.body.data.id}`)
      .set(originHeader)
      .send({ isActive: false });
    expect(deactivated.status).toBe(200);
    expect(deactivated.body.data.isActive).toBe(false);

    expect((await staffLogin.get("/api/orders").set(originHeader)).status).toBe(
      401,
    );
    const blockedLogin = await agent(app)
      .post("/api/auth/sign-in/email")
      .set(originHeader)
      .send({ email, password: "Staff-baru-123!" });
    expect(blockedLogin.status).toBe(403);
  });

  it("resolves email-or-phone login only after the password matches", async () => {
    const owner = await ownerAgent();
    const email = `phone-${Date.now()}-${Math.floor(Math.random() * 1000)}@example.com`;
    const created = await owner.post("/api/users").set(originHeader).send({
      name: "Karyawan Telepon",
      email,
      phone: "0812-7777-8888",
      password: "Staff-telepon-123!",
      role: "staff",
    });
    expect(created.status).toBe(201);

    const duplicatePhone = await owner
      .post("/api/users")
      .set(originHeader)
      .send({
        name: "Duplikat",
        email: `dup-${Date.now()}@example.com`,
        phone: "0812-7777-8888",
        password: "Staff-telepon-123!",
        role: "staff",
      });
    expect(duplicatePhone.status).toBe(409);
    expect(duplicatePhone.body.error.code).toBe("PHONE_TAKEN");

    const resolved = await agent(app)
      .post("/api/login/resolve")
      .set(originHeader)
      .send({ identifier: "0812-7777-8888", password: "Staff-telepon-123!" });
    expect(resolved.status).toBe(200);
    expect(resolved.body.data.email).toBe(email);

    const international = await agent(app)
      .post("/api/login/resolve")
      .set(originHeader)
      .send({ identifier: "6281277778888", password: "Staff-telepon-123!" });
    expect(international.status).toBe(200);
    expect(international.body.data.email).toBe(email);

    const wrong = await agent(app)
      .post("/api/login/resolve")
      .set(originHeader)
      .send({ identifier: "0812-7777-8888", password: "salah-sekali" });
    expect(wrong.status).toBe(401);
    expect(wrong.body.error.code).toBe("INVALID_CREDENTIALS");

    const noOrigin = await agent(app)
      .post("/api/login/resolve")
      .send({ identifier: "0812-7777-8888", password: "Staff-telepon-123!" });
    expect(noOrigin.status).toBe(403);
  });

  it("returns owner dashboard and reports with real aggregates", async () => {
    const owner = await ownerAgent();
    const { service, customer } = await seedBasics(owner);
    const created = await owner
      .post("/api/orders")
      .set(originHeader)
      .send({
        customerId: customer.id,
        items: [{ serviceId: service.id, quantity: 2 }],
        discount: 0,
      });
    expect(created.status).toBe(201);

    const dashboard = await owner.get("/api/dashboard").set(originHeader);
    expect(dashboard.status).toBe(200);
    expect(dashboard.body.data.today.orderCount).toBeGreaterThan(0);
    expect(dashboard.body.data.daily).toHaveLength(7);
    expect(dashboard.body.data.recentOrders[0].orderCode).toBe(
      created.body.data.orderCode,
    );

    for (const period of ["day", "week", "month"]) {
      const report = await owner
        .get(`/api/reports?period=${period}`)
        .set(originHeader);
      expect(report.status).toBe(200);
      expect(report.body.data.period).toBe(period);
      expect(report.body.data.series.length).toBeGreaterThan(0);
      expect(report.body.data.topServices.length).toBeGreaterThan(0);
    }
  });
});
