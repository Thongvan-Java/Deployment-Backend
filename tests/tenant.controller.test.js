import request from "supertest";
import { jest } from "@jest/globals";

// ✅ Mock dependencies before importing the app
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

// ✅ Prisma Mock
const mockPrisma = {
  tenant: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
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

// ✅ User Service Mock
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

// ✅ Cloudinary Mock
jest.unstable_mockModule(
  "../source/cloudinary/deleteCloudinaryImage.js",
  () => ({
    __esModule: true,
    deleteCloudinaryImage: jest.fn().mockResolvedValue(true),
  })
);

// ✅ Imports after mocks
const { prisma } = await import("../source/model/prisma.js");
const { deleteCloudinaryImage } = await import(
  "../source/cloudinary/deleteCloudinaryImage.js"
);

// ✅ Tenant Controller Tests
describe("🧪 Tenant Controller API Tests", () => {
  let app;

  const mockTenant = {
    id: "60d5ec49a9a3f22a3c9a3e1a", // Valid ObjectId
    first_name: "Test",
    last_name: "Tenant",
    gender: "male",
    email: "tenant@example.com",
    phone: "12345678",
    profile: "http://example.com/profile.jpg",
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    app = (await import("../server.js")).default;
  });

  // ✅ POST /api/tenant/insert
  describe("POST /api/tenant/insert", () => {
    it("should create a new tenant successfully", async () => {
      prisma.tenant.findFirst.mockResolvedValue(null);
      prisma.tenant.create.mockResolvedValue(mockTenant);

      const res = await request(app)
        .post("/api/tenant/insert")
        .set("Authorization", "Bearer user_token")
        .send({
          first_name: "Test",
          last_name: "Tenant",
          gender: "male",
          email: "tenant@example.com",
          phone: "12345678",
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.data.email).toBe("tenant@example.com");
    });

    it("should fail if email already exists", async () => {
      prisma.tenant.findFirst.mockResolvedValue(mockTenant);

      const res = await request(app)
        .post("/api/tenant/insert")
        .set("Authorization", "Bearer user_token")
        .send({
          first_name: "Test",
          last_name: "Tenant",
          gender: "male",
          email: "tenant@example.com",
          phone: "87654321",
        });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toMatch(/Already exists: email/i);
    });

    it("should return 401 if not authenticated", async () => {
      const res = await request(app).post("/api/tenant/insert").send(mockTenant);
      expect(res.statusCode).toBe(401);
    });
  });

  // ✅ GET /api/tenant/getAll
  describe("GET /api/tenant/getAll", () => {
    it("should return all tenants for an admin", async () => {
      prisma.tenant.findMany.mockResolvedValue([mockTenant]);

      const res = await request(app)
        .get("/api/tenant/getAll")
        .set("Authorization", "Bearer admin_token");

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBe(1);
    });

    it("should return 403 for a non-admin user", async () => {
      const res = await request(app)
        .get("/api/tenant/getAll")
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(403);
    });
  });

  // ✅ GET /api/tenant/getOne/:tenant_id
  describe("GET /api/tenant/getOne/:tenant_id", () => {
    it("should return a single tenant by ID", async () => {
      prisma.tenant.findUnique.mockResolvedValue(mockTenant);

      const res = await request(app)
        .get(`/api/tenant/getOne/${mockTenant.id}`)
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(200);
      expect(res.body.data.id).toBe(mockTenant.id);
    });

    it("should return 404 if tenant not found", async () => {
      prisma.tenant.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .get("/api/tenant/getOne/60d5ec49a9a3f22a3c9a3e1b")
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(404);
    });
  });

  // ✅ PUT /api/tenant/update/:tenant_id
  describe("PUT /api/tenant/update/:tenant_id", () => {
    it("should update a tenant successfully by an admin", async () => {
      const updatedTenant = { ...mockTenant, first_name: "Updated" };

      prisma.tenant.findUnique.mockResolvedValue(mockTenant);
      prisma.tenant.update.mockResolvedValue(updatedTenant);

      const res = await request(app)
        .put(`/api/tenant/update/${mockTenant.id}`)
        .set("Authorization", "Bearer admin_token")
        .send({ first_name: "Updated" });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.first_name).toBe("Updated");
    });

    it("should return 403 for a non-admin user", async () => {
      const res = await request(app)
        .put(`/api/tenant/update/${mockTenant.id}`)
        .set("Authorization", "Bearer user_token")
        .send({ first_name: "Updated" });

      expect(res.statusCode).toBe(403);
    });
  });

  // ✅ DELETE /api/tenant/delete/:tenant_id
  describe("DELETE /api/tenant/delete/:tenant_id", () => {
    it("should delete a tenant successfully by an admin", async () => {
      prisma.tenant.findUnique.mockResolvedValue(mockTenant);
      prisma.tenant.delete.mockResolvedValue(mockTenant);

      const res = await request(app)
        .delete(`/api/tenant/delete/${mockTenant.id}`)
        .set("Authorization", "Bearer admin_token");

      expect(res.statusCode).toBe(200);
      expect(deleteCloudinaryImage).toHaveBeenCalledWith(mockTenant.profile);
      expect(res.body.message).toMatch(/deleted/i);
    });

    it("should return 404 if tenant not found", async () => {
      prisma.tenant.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .delete("/api/tenant/delete/60d5ec49a9a3f22a3c9a3e1b")
        .set("Authorization", "Bearer admin_token");

      expect(res.statusCode).toBe(404);
    });

    it("should return 403 for a non-admin user", async () => {
      const res = await request(app)
        .delete(`/api/tenant/delete/${mockTenant.id}`)
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(403);
    });
  });
});
