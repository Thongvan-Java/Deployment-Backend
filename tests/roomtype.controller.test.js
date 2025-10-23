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
const mockRoomType = {
  findUnique: jest.fn(),
  findFirst: jest.fn(),
  findMany: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  delete: jest.fn(),
};

jest.unstable_mockModule("../source/model/prisma.js", () => ({
  __esModule: true,
  prisma: {
    roomtype: mockRoomType,
  },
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

// Mock file upload modules to prevent startup errors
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

describe("🧪 RoomType Controller API Tests", () => {
  let app;

  const mockRoomType = {
    id: "60d5ec49a9a3f22a3c9a3e1f",
    name: "Single Room",
    price: 100,
    description: "A cozy single room.",
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.restoreAllMocks();
    app = (await import("../server.js")).default;
  });

  /* ----------------------------- POST /create ----------------------------- */
  describe("POST /api/roomtype/create", () => {
    it("should create a new room type if admin", async () => {
      prisma.roomtype.findFirst.mockResolvedValue(null);
      prisma.roomtype.create.mockResolvedValue(mockRoomType);

      const res = await request(app)
        .post("/api/roomtype/create")
        .set("Authorization", "Bearer admin_token")
        .send({ name: "Single Room", price: 100 });

      expect(res.statusCode).toBe(201);
      expect(res.body.data.name).toBe("Single Room");
    });

    it("should fail if room type name already exists", async () => {
      prisma.roomtype.findFirst.mockResolvedValue(mockRoomType);

      const res = await request(app)
        .post("/api/roomtype/create")
        .set("Authorization", "Bearer admin_token")
        .send({ name: "Single Room", price: 100 });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toMatch(/already exists/i);
    });

    it("should return 403 for a non-admin user", async () => {
      const res = await request(app)
        .post("/api/roomtype/create")
        .set("Authorization", "Bearer user_token")
        .send({ name: "Single Room", price: 100 });

      expect(res.statusCode).toBe(403);
    });
  });

  /* ----------------------------- GET /getAll ------------------------------ */
  describe("GET /api/roomtype/getAll", () => {
    it("should return all room types", async () => {
      prisma.roomtype.findMany.mockResolvedValue([mockRoomType]);

      const res = await request(app)
        .get("/api/roomtype/getAll")
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
      expect(res.body.data.length).toBe(1);
    });
  });

  /* ---------------------------- GET /getOne/:id --------------------------- */
  describe("GET /api/roomtype/getOne/:roomtype_id", () => {
    it("should return a single room type by ID", async () => {
      prisma.roomtype.findUnique.mockResolvedValue(mockRoomType);

      const res = await request(app)
        .get(`/api/roomtype/getOne/${mockRoomType.id}`)
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(200);
      expect(res.body.data.id).toBe(mockRoomType.id);
    });

    it("should return 404 if room type not found", async () => {
      prisma.roomtype.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .get("/api/roomtype/getOne/60d5ec49a9a3f22a3c9a3e20")
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(404);
    });
  });

  /* --------------------------- PUT /update/:id ---------------------------- */
  describe("PUT /api/roomtype/update/:roomtype_id", () => {
    it("should update a room type if admin", async () => {
      const updatedRoomType = { ...mockRoomType, price: 120 };
      // Controller does not findUnique before update, it directly updates.
      prisma.roomtype.update.mockResolvedValue(updatedRoomType);

      const res = await request(app)
        .put(`/api/roomtype/update/${mockRoomType.id}`)
        .set("Authorization", "Bearer admin_token")
        .send({ price: 120 });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.price).toBe(120);
    });

    it("should return 403 for a non-admin user", async () => {
      // No need to mock findUnique as the auth middleware runs first

      const res = await request(app)
        .put(`/api/roomtype/update/${mockRoomType.id}`)
        .set("Authorization", "Bearer user_token")
        .send({ price: 120 });

      expect(res.statusCode).toBe(403);
    });
  });

  /* --------------------------- DELETE /delete/:id -------------------------- */
  describe("DELETE /api/roomtype/delete/:roomtype_id", () => {
    it("should delete a room type if admin", async () => {
      prisma.roomtype.findUnique.mockResolvedValue(mockRoomType);
      prisma.roomtype.delete.mockResolvedValue(mockRoomType);

      const res = await request(app)
        .delete(`/api/roomtype/delete/${mockRoomType.id}`)
        .set("Authorization", "Bearer admin_token");

      expect(res.statusCode).toBe(200);
      expect(res.body.message).toMatch(/deleted/i);
    });
  });
});
