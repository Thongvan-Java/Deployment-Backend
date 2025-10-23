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
  booking: {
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
    if (token === "admin_token") {
      return { id: "admin1", role: "admin" };
    }
    if (token === "user_token") {
      return { id: "user1", role: "user" };
    }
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

describe("🧪 Booking Controller API Tests", () => {
  let app;
  const mockBooking = {
    id: "b12345678901234567890123",
    tenant_id: "t12345678901234567890123",
    room_id: "r12345678901234567890123",
    booking_date: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString(), // Tomorrow
    status: "pending",
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    app = (await import("../server.js")).default;
  });

  // POST /api/booking/create
  describe("POST /api/booking/create", () => {
    it("should create a new booking successfully", async () => {
      prisma.booking.create.mockResolvedValue(mockBooking);

      const res = await request(app)
        .post("/api/booking/create")
        .set("Authorization", "Bearer user_token")
        .send(mockBooking);

      expect(res.statusCode).toBe(201);
      expect(res.body.data.id).toBe(mockBooking.id);
    });

    it("should fail if booking date is in the past", async () => {
      const pastBooking = { ...mockBooking, booking_date: "2020-01-01T00:00:00.000Z" };
      const res = await request(app)
        .post("/api/booking/create")
        .set("Authorization", "Bearer user_token")
        .send(pastBooking);

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toMatch(/cannot be in the past/);
    });

    it("should fail with invalid tenant_id", async () => {
      const invalidBooking = { ...mockBooking, tenant_id: "invalid" };
      const res = await request(app)
        .post("/api/booking/create")
        .set("Authorization", "Bearer user_token")
        .send(invalidBooking);

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toMatch(/Invalid tenant_id format/);
    });

    it("should return 401 if not authenticated", async () => {
      const res = await request(app).post("/api/booking/create").send(mockBooking);
      expect(res.statusCode).toBe(401);
    });
  });

  // GET /api/booking/getAll
  describe("GET /api/booking/getAll", () => {
    it("should return all bookings for an admin", async () => {
      prisma.booking.findMany.mockResolvedValue([mockBooking]);
      const res = await request(app)
        .get("/api/booking/getAll")
        .set("Authorization", "Bearer admin_token");

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it("should return 403 for a non-admin user", async () => {
      const res = await request(app)
        .get("/api/booking/getAll")
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(403);
    });
  });

  // GET /api/booking/getOne/:booking_id
  describe("GET /api/booking/getOne/:booking_id", () => {
    it("should return a single booking by ID", async () => {
      prisma.booking.findUnique.mockResolvedValue(mockBooking);
      const res = await request(app)
        .get(`/api/booking/getOne/${mockBooking.id}`)
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(200);
      expect(res.body.data.id).toBe(mockBooking.id);
    });

    it("should return 404 if booking not found", async () => {
      prisma.booking.findUnique.mockResolvedValue(null);
      const res = await request(app)
        .get("/api/booking/getOne/123456789012345678901234") // Use a valid 24-character hex string
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(404);
    });
  });

  // PUT /api/booking/update/:booking_id
  describe("PUT /api/booking/update/:booking_id", () => {
    it("should update a booking status by an admin", async () => {
      const updatedBooking = { ...mockBooking, status: "confirmed" };
      prisma.booking.findUnique.mockResolvedValue(mockBooking);
      prisma.booking.update.mockResolvedValue(updatedBooking);

      const res = await request(app)
        .put(`/api/booking/update/${mockBooking.id}`)
        .set("Authorization", "Bearer admin_token")
        .send({ status: "confirmed" });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.status).toBe("confirmed");
    });

    it("should return 403 for a non-admin user", async () => {
      const res = await request(app)
        .put(`/api/booking/update/${mockBooking.id}`)
        .set("Authorization", "Bearer user_token")
        .send({ status: "confirmed" });

      expect(res.statusCode).toBe(403);
    });
  });

  // DELETE /api/booking/delete/:booking_id
  describe("DELETE /api/booking/delete/:booking_id", () => {
    it("should delete a booking by an admin", async () => {
      prisma.booking.findUnique.mockResolvedValue(mockBooking);
      prisma.booking.delete.mockResolvedValue(mockBooking);

      const res = await request(app)
        .delete(`/api/booking/delete/${mockBooking.id}`)
        .set("Authorization", "Bearer admin_token");

      expect(res.statusCode).toBe(200);
      expect(res.body.message).toMatch(/deleted/i);
    });
  });
});