import request from "supertest";
import { jest } from "@jest/globals";

/* ------------------------- 🧩 Mock Dependencies ------------------------- */

// Mock global configuration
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

// Mock Prisma model
const mockPrisma = {
  stay: {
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

// Mock user service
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

// Mock file upload modules
jest.unstable_mockModule("cloudinary", () => ({
  __esModule: true,
  v2: {
    config: jest.fn(),
    uploader: { upload: jest.fn(), destroy: jest.fn() },
  },
}));

jest.unstable_mockModule("multer-storage-cloudinary", () => ({
  __esModule: true,
  CloudinaryStorage: jest.fn(),
}));

jest.unstable_mockModule("../source/cloudinary/cloudinary.folderImage.js", () => ({
  __esModule: true,
  userStorage: {},
  tenantStorage: {},
  roomTypeStorage: {},
  cloudinary: {
    v2: {
      uploader: { upload: jest.fn(), destroy: jest.fn() },
    },
  },
}));

jest.unstable_mockModule("multer", () => ({
  __esModule: true,
  default: jest.fn(() => ({
    single: jest.fn(() => (req, res, next) => next()),
  })),
}));

/* ----------------------------- 🧪 Test Suite ----------------------------- */

const { prisma } = await import("../source/model/prisma.js");

describe("🧪 Stay Controller API Tests", () => {
  let app;

  const mockStay = {
    id: "60d5ec49a9a3f22a3c9a3e21",
    tenant_id: "60d5ec49a9a3f22a3c9a3e1a",
    room_id: "60d5ec49a9a3f22a3c9a3e1c",
    check_in: new Date().toISOString(),
    check_out: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(), // +30 days
    status: "ongoing",
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    app = (await import("../server.js")).default;
  });

  /* ----------------------------- POST /create ----------------------------- */
  describe("POST /api/stay/create", () => {
    it("should create a new stay successfully", async () => {
      prisma.stay.create.mockResolvedValue(mockStay);

      const res = await request(app)
        .post("/api/stay/create")
        .set("Authorization", "Bearer user_token")
        .send(mockStay);

      expect(res.statusCode).toBe(201);
      expect(res.body.data.id).toBe(mockStay.id);
    });

    it("should return 401 if not authenticated", async () => {
      const res = await request(app).post("/api/stay/create").send(mockStay);
      expect(res.statusCode).toBe(401);
    });
  });

  /* ----------------------------- GET /getAll ------------------------------ */
  describe("GET /api/stay/getAll", () => {
    it("should return all stays for an admin", async () => {
      prisma.stay.findMany.mockResolvedValue([mockStay]);

      const res = await request(app)
        .get("/api/stay/getAll")
        .set("Authorization", "Bearer admin_token");

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it("should return 403 for a non-admin user", async () => {
      const res = await request(app)
        .get("/api/stay/getAll")
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(403);
    });
  });

  /* ---------------------------- GET /getOne/:id --------------------------- */
  describe("GET /api/stay/getOne/:stay_id", () => {
    it("should return a single stay by ID", async () => {
      prisma.stay.findUnique.mockResolvedValue(mockStay);

      const res = await request(app)
        .get(`/api/stay/getOne/${mockStay.id}`)
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(200);
      expect(res.body.data.id).toBe(mockStay.id);
    });

    it("should return 404 if stay not found", async () => {
      prisma.stay.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .get("/api/stay/getOne/60d5ec49a9a3f22a3c9a3e22")
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(404);
    });
  });

  /* ---------------------------- PUT /update/:id --------------------------- */
  describe("PUT /api/stay/update/:stay_id", () => {
    it("should update a stay by an admin", async () => {
      const updatedStay = { ...mockStay, status: "completed" };
      prisma.stay.findUnique.mockResolvedValue(mockStay);
      prisma.stay.update.mockResolvedValue(updatedStay);

      const res = await request(app)
        .put(`/api/stay/update/${mockStay.id}`)
        .set("Authorization", "Bearer admin_token")
        .send({ status: "completed" });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.status).toBe("completed");
    });
  });

  /* ---------------------------- DELETE /delete ---------------------------- */
  describe("DELETE /api/stay/delete/:stay_id", () => {
    it("should delete a stay by an admin", async () => {
      prisma.stay.findUnique.mockResolvedValue(mockStay);
      prisma.stay.delete.mockResolvedValue(mockStay);

      const res = await request(app)
        .delete(`/api/stay/delete/${mockStay.id}`)
        .set("Authorization", "Bearer admin_token");

      expect(res.statusCode).toBe(200);
      expect(res.body.message).toMatch(/deleted/i);
    });
  });
});
