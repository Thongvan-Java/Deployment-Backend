import request from "supertest";
import { jest } from "@jest/globals";

// Mock dependencies before importing the app
jest.unstable_mockModule("../source/config/globalkeys.js", () => ({
  __esModule: true,
  PORT: "3000",
  DATABASE_URL: "test_database_url",
  CLOUDINARY_CLOUD_NAME: "test_cloudinary_cloud_name",
  CLOUDINARY_API_KEY: "test_cloudinary_api_key",
  CLOUDINARY_API_SECRET: "test_cloudinary_api_secret",
  SECRET_KEY: "test_secret_key",
  SECRET_KEY_REFRESH: "test_refresh_key",
  JWT_ACCESS_EXPIRES_IN: "1h",
  JWT_REFRESH_EXPIRES_IN: "7d",
}));

const mockPrisma = {
  payment: {
    findUnique: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
};

jest.unstable_mockModule("../source/model/prisma.js", () => ({
  __esModule: true,
  prisma: mockPrisma,
}));

jest.unstable_mockModule("../source/services/user.service.js", () => ({
  __esModule: true,
  VerifyToken: jest.fn(async (token) => {
    if (token === "admin_token") return { id: "admin1", role: "admin" };
    if (token === "user_token") return { id: "user1", role: "user" };
    return null;
  }),
  Encrypt: jest.fn(),
  Decrypt: jest.fn(),
  GenerateToken: jest.fn(),
  VerifyRefreshToken: jest.fn(),
  FindOneUser: jest.fn(),
  CheckPassword: jest.fn(),
}));

// Mocks for file upload modules to prevent server startup errors
jest.unstable_mockModule('cloudinary', () => ({ __esModule: true, v2: { config: jest.fn(), uploader: { upload: jest.fn(), destroy: jest.fn() } } }));
jest.unstable_mockModule('multer-storage-cloudinary', () => ({ __esModule: true, CloudinaryStorage: jest.fn() }));
jest.unstable_mockModule("../source/cloudinary/cloudinary.folderImage.js", () => ({ __esModule: true, userStorage: {}, tenantStorage: {}, roomTypeStorage: {}, cloudinary: { v2: { uploader: { upload: jest.fn(), destroy: jest.fn() } } } }));
jest.unstable_mockModule('multer', () => ({ __esModule: true, default: jest.fn(() => ({ single: jest.fn((f) => (req, res, next) => next()) })) }));

const { prisma } = await import("../source/model/prisma.js");

describe("🧪 Payment Controller API Tests", () => {
  let app;
  const mockPayment = {
    id: "60d5ec49a9a3f22a3c9a3e27",
    tenant_id: "60d5ec49a9a3f22a3c9a3e1a",
    user_id: "60d5ec49a9a3f22a3c9a3e1b",
    stay_id: "60d5ec49a9a3f22a3c9a3e21",
    amount: 500,
    payment_date: new Date().toISOString(),
    method: "cash",
    status: "paid",
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    app = (await import("../server.js")).default;
  });

  // POST /api/payment/create
  describe("POST /api/payment/create", () => {
    it("should create a new payment successfully", async () => {
      prisma.payment.create.mockResolvedValue(mockPayment);

      const res = await request(app)
        .post("/api/payment/create")
        .set("Authorization", "Bearer user_token")
        .send(mockPayment);

      expect(res.statusCode).toBe(201);
      expect(res.body.data.id).toBe(mockPayment.id);
    });
  });

  // GET /api/payment/getAll
  describe("GET /api/payment/getAll", () => {
    it("should return all payments for an admin", async () => {
      prisma.payment.findMany.mockResolvedValue([mockPayment]);
      const res = await request(app)
        .get("/api/payment/getAll")
        .set("Authorization", "Bearer admin_token");

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  // GET /api/payment/getOne/:payment_id
  describe("GET /api/payment/getOne/:payment_id", () => {
    it("should return a single payment by ID", async () => {
      prisma.payment.findUnique.mockResolvedValue(mockPayment);
      const res = await request(app)
        .get(`/api/payment/getOne/${mockPayment.id}`)
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(200);
      expect(res.body.data.id).toBe(mockPayment.id);
    });

    it("should return 404 if payment not found", async () => {
      prisma.payment.findUnique.mockResolvedValue(null);
      const res = await request(app)
        .get("/api/payment/getOne/60d5ec49a9a3f22a3c9a3e28")
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(404);
    });
  });

  // PUT /api/payment/update/:payment_id
  describe("PUT /api/payment/update/:payment_id", () => {
    it("should update a payment by an admin", async () => {
      const updatedPayment = { ...mockPayment, status: "failed" };
      prisma.payment.findUnique.mockResolvedValue(mockPayment);
      prisma.payment.update.mockResolvedValue(updatedPayment);

      const res = await request(app)
        .put(`/api/payment/update/${mockPayment.id}`)
        .set("Authorization", "Bearer admin_token")
        .send({ status: "failed" });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.status).toBe("failed");
    });
  });

  // DELETE /api/payment/delete/:payment_id
  describe("DELETE /api/payment/delete/:payment_id", () => {
    it("should delete a payment by an admin", async () => {
      prisma.payment.findUnique.mockResolvedValue(mockPayment);
      prisma.payment.delete.mockResolvedValue(mockPayment);

      const res = await request(app)
        .delete(`/api/payment/delete/${mockPayment.id}`)
        .set("Authorization", "Bearer admin_token");

      expect(res.statusCode).toBe(200);
      expect(res.body.message).toMatch(/deleted/i);
    });
  });
});