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
  notification: {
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

describe("🧪 Notification Controller API Tests", () => {
  let app;
  const mockNotification = {
    id: "60d5ec49a9a3f22a3c9a3e23",
    tenant_id: "60d5ec49a9a3f22a3c9a3e1a",
    user_id: "60d5ec49a9a3f22a3c9a3e1b",
    message: "Your rent is due.",
    is_read: false,
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    app = (await import("../server.js")).default;
  });

  // POST /api/notification/create
  describe("POST /api/notification/create", () => {
    it("should create a new notification successfully", async () => {
      prisma.notification.create.mockResolvedValue(mockNotification);

      const res = await request(app)
        .post("/api/notification/create")
        .set("Authorization", "Bearer admin_token")
        .send(mockNotification);

      expect(res.statusCode).toBe(201);
      expect(res.body.data.message).toBe("Your rent is due.");
    });
  });

  // GET /api/notification/getAll
  describe("GET /api/notification/getAll", () => {
    it("should return all notifications for an admin", async () => {
      prisma.notification.findMany.mockResolvedValue([mockNotification]);
      const res = await request(app)
        .get("/api/notification/getAll")
        .set("Authorization", "Bearer admin_token");

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it("should return 403 for a non-admin user", async () => {
      const res = await request(app)
        .get("/api/notification/getAll")
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(403);
    });
  });

  // GET /api/notification/getOne/:notification_id
  describe("GET /api/notification/getOne/:notification_id", () => {
    it("should return a single notification by ID", async () => {
      prisma.notification.findUnique.mockResolvedValue(mockNotification);
      const res = await request(app)
        .get(`/api/notification/getOne/${mockNotification.id}`)
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(200);
      expect(res.body.data.id).toBe(mockNotification.id);
    });

    it("should return 404 if notification not found", async () => {
      prisma.notification.findUnique.mockResolvedValue(null);
      const res = await request(app)
        .get("/api/notification/getOne/60d5ec49a9a3f22a3c9a3e24")
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(404);
    });
  });

  // PUT /api/notification/update/:notification_id
  describe("PUT /api/notification/update/:notification_id", () => {
    it("should update a notification by an admin", async () => {
      const updatedNotification = { ...mockNotification, is_read: true };
      prisma.notification.findUnique.mockResolvedValue(mockNotification);
      prisma.notification.update.mockResolvedValue(updatedNotification);

      const res = await request(app)
        .put(`/api/notification/update/${mockNotification.id}`)
        .set("Authorization", "Bearer admin_token")
        .send({ is_read: true });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.is_read).toBe(true);
    });
  });

  // DELETE /api/notification/delete/:notification_id
  describe("DELETE /api/notification/delete/:notification_id", () => {
    it("should delete a notification by an admin", async () => {
      prisma.notification.findUnique.mockResolvedValue(mockNotification);
      prisma.notification.delete.mockResolvedValue(mockNotification);

      const res = await request(app)
        .delete(`/api/notification/delete/${mockNotification.id}`)
        .set("Authorization", "Bearer admin_token");

      expect(res.statusCode).toBe(200);
      expect(res.body.message).toMatch(/deleted/i);
    });
  });
});