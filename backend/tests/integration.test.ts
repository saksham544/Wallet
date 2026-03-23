import { describe, test, expect } from "bun:test";
import { api, authenticatedApi, signUpTestUser, expectStatus } from "./helpers";

describe("API Integration Tests", () => {
  let authToken: string;
  let walletId: string;
  let transactionId: string;
  let contactId: string;

  test("Sign up test user", async () => {
    const { token, user } = await signUpTestUser();
    authToken = token;
    expect(authToken).toBeDefined();
  });

  // Wallet CRUD flow
  test("Get wallet before creating (should 404)", async () => {
    const res = await authenticatedApi("/api/wallet", authToken);
    await expectStatus(res, 404);
  });

  test("Create wallet with missing fields (should 400)", async () => {
    const res = await authenticatedApi("/api/wallet", authToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ esewa_id: "9841000000" }),
    });
    await expectStatus(res, 400);
  });

  test("Create wallet (should 201)", async () => {
    const res = await authenticatedApi("/api/wallet", authToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        esewa_id: "9841000000",
        pin: "1234",
      }),
    });
    await expectStatus(res, 201);
    const data = await res.json();
    walletId = data.id;
    expect(data.userId).toBeDefined();
  });

  test("Get wallet after creating (should 200)", async () => {
    const res = await authenticatedApi("/api/wallet", authToken);
    await expectStatus(res, 200);
    const data = await res.json();
    expect(data.id).toBe(walletId);
  });

  test("Create wallet again (should 409 conflict)", async () => {
    const res = await authenticatedApi("/api/wallet", authToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        esewa_id: "9841000001",
        pin: "1234",
      }),
    });
    await expectStatus(res, 409);
  });

  // Wallet load money
  test("Load money with missing fields (should 400)", async () => {
    const res = await authenticatedApi("/api/wallet/load", authToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: 1000 }),
    });
    await expectStatus(res, 400);
  });

  test("Load money into wallet (should 200)", async () => {
    const res = await authenticatedApi("/api/wallet/load", authToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        amount: 1000,
        pin: "1234",
      }),
    });
    await expectStatus(res, 200);
    const data = await res.json();
    transactionId = data.id;
    expect(data.id).toBeDefined();
    expect(data.amount).toBeDefined();
  });

  // Wallet send money
  test("Send money with missing fields (should 400)", async () => {
    const res = await authenticatedApi("/api/wallet/send", authToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ receiver_esewa_id: "9841000001" }),
    });
    await expectStatus(res, 400);
  });

  test("Send money to non-existent user (should 404)", async () => {
    const res = await authenticatedApi("/api/wallet/send", authToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        receiver_esewa_id: "9999999999",
        amount: 100,
        pin: "1234",
      }),
    });
    await expectStatus(res, 404);
  });

  // Wallet pay
  test("Pay with missing fields (should 400)", async () => {
    const res = await authenticatedApi("/api/wallet/pay", authToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ receiver_esewa_id: "9841000001" }),
    });
    await expectStatus(res, 400);
  });

  test("Pay to non-existent user (should 404)", async () => {
    const res = await authenticatedApi("/api/wallet/pay", authToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        receiver_esewa_id: "9999999999",
        amount: 100,
        pin: "1234",
        type: "payment",
      }),
    });
    await expectStatus(res, 404);
  });

  // Transaction flow
  test("List transactions (should 200)", async () => {
    const res = await authenticatedApi("/api/transactions", authToken);
    await expectStatus(res, 200);
    const data = await res.json();
    expect(Array.isArray(data.transactions)).toBe(true);
    expect(typeof data.total).toBe("number");
  });

  test("List transactions with pagination (should 200)", async () => {
    const res = await authenticatedApi("/api/transactions?limit=10&offset=0", authToken);
    await expectStatus(res, 200);
    const data = await res.json();
    expect(Array.isArray(data.transactions)).toBe(true);
  });

  test("Get transaction by ID (should 200)", async () => {
    const res = await authenticatedApi(`/api/transactions/${transactionId}`, authToken);
    await expectStatus(res, 200);
    const data = await res.json();
    expect(data.id).toBe(transactionId);
  });

  test("Get non-existent transaction (should 404)", async () => {
    const res = await authenticatedApi("/api/transactions/00000000-0000-0000-0000-000000000000", authToken);
    await expectStatus(res, 404);
  });

  // Contact CRUD flow
  test("List contacts (should 200)", async () => {
    const res = await authenticatedApi("/api/contacts", authToken);
    await expectStatus(res, 200);
    const data = await res.json();
    expect(Array.isArray(data)).toBe(true);
  });

  test("Create contact with missing fields (should 400)", async () => {
    const res = await authenticatedApi("/api/contacts", authToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: "Test Contact" }),
    });
    await expectStatus(res, 400);
  });

  test("Create contact (should 201)", async () => {
    const res = await authenticatedApi("/api/contacts", authToken, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: "Test Contact",
        esewa_id: "9841000001",
      }),
    });
    await expectStatus(res, 201);
    const data = await res.json();
    contactId = data.id;
    expect(data.userId).toBeDefined();
    expect(data.name).toBe("Test Contact");
  });

  test("Delete contact (should 200)", async () => {
    const res = await authenticatedApi(`/api/contacts/${contactId}`, authToken, {
      method: "DELETE",
    });
    await expectStatus(res, 200);
    const data = await res.json();
    expect(data.success).toBe(true);
  });

  test("Delete non-existent contact (should 404)", async () => {
    const res = await authenticatedApi("/api/contacts/00000000-0000-0000-0000-000000000000", authToken, {
      method: "DELETE",
    });
    await expectStatus(res, 404);
  });

  // User lookup
  test("Look up user by eSewa ID (should 200)", async () => {
    const res = await authenticatedApi("/api/users/lookup?esewa_id=9841000001", authToken);
    await expectStatus(res, 200);
    const data = await res.json();
    expect(typeof data.found).toBe("boolean");
  });

  test("Look up non-existent eSewa ID (should 200)", async () => {
    const res = await authenticatedApi("/api/users/lookup?esewa_id=9999999999", authToken);
    await expectStatus(res, 200);
    const data = await res.json();
    expect(data.found).toBe(false);
  });

  // Authentication checks
  test("Access wallet without auth (should 401)", async () => {
    const res = await api("/api/wallet");
    await expectStatus(res, 401);
  });

  test("Create transaction without auth (should 401)", async () => {
    const res = await api("/api/transactions");
    await expectStatus(res, 401);
  });

  test("Access contacts without auth (should 401)", async () => {
    const res = await api("/api/contacts");
    await expectStatus(res, 401);
  });

  test("Access user lookup without auth (should 401)", async () => {
    const res = await api("/api/users/lookup?esewa_id=9841000001");
    await expectStatus(res, 401);
  });
});
