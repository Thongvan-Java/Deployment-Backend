import request from "supertest";
import { jest } from "@jest/globals";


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
  rentalcontract: {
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
jest.unstable_mockModule("cloudinary", () => ({
  __esModule: true,
  v2: { config: jest.fn(), uploader: { upload: jest.fn(), destroy: jest.fn() } },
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
  cloudinary: { v2: { uploader: { upload: jest.fn(), destroy: jest.fn() } } },
}));

jest.unstable_mockModule("multer", () => ({
  __esModule: true,
  default: jest.fn(() => ({ single: jest.fn((f) => (req, res, next) => next()) })),
}));

const { prisma } = await import("../source/model/prisma.js");

describe("🧪 RentalContract Controller API Tests", () => {
  let app;

  const mockRentalContract = {
    id: "60d5ec49a9a3f22a3c9a3e25",
    tenant_id: "60d5ec49a9a3f22a3c9a3e1a",
    room_id: "60d5ec49a9a3f22a3c9a3e1c",
    start_date: new Date().toISOString(),
    end_date: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
    rent_amount: 500,
    status: "active",
    deposit: 500,
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    app = (await import("../server.js")).default;
  });

  // POST /api/rentalcontract/create
  describe("POST /api/rentalcontract/create", () => {
    it("should create a new rental contract successfully", async () => {
      prisma.rentalcontract.create.mockResolvedValue(mockRentalContract);

      const res = await request(app)
        .post("/api/rentalcontract/create")
        .set("Authorization", "Bearer user_token")
        .send(mockRentalContract);

      expect(res.statusCode).toBe(201);
      expect(res.body.data.id).toBe(mockRentalContract.id);
    });
  });

  // GET /api/rentalcontract/getAll
  describe("GET /api/rentalcontract/getAll", () => {
    it("should return all rental contracts", async () => {
      prisma.rentalcontract.findMany.mockResolvedValue([mockRentalContract]);

      const res = await request(app)
        .get("/api/rentalcontract/getAll")
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

  // GET /api/rentalcontract/getOne/:rentalcontract_id
  describe("GET /api/rentalcontract/getOne/:rentalcontract_id", () => {
    it("should return a single rental contract by ID", async () => {
      prisma.rentalcontract.findUnique.mockResolvedValue(mockRentalContract);

      const res = await request(app)
        .get(`/api/rentalcontract/getOne/${mockRentalContract.id}`)
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(200);
      expect(res.body.data.id).toBe(mockRentalContract.id);
    });

    it("should return 404 if rental contract not found", async () => {
      prisma.rentalcontract.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .get("/api/rentalcontract/getOne/60d5ec49a9a3f22a3c9a3e26")
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(404);
    });
  });

  // PUT /api/rentalcontract/update/:rentalcontract_id
  describe("PUT /api/rentalcontract/update/:rentalcontract_id", () => {
    it("should update a rental contract by an admin", async () => {
      const updatedContract = { ...mockRentalContract, status: "expired" };

      prisma.rentalcontract.findUnique.mockResolvedValue(mockRentalContract);
      prisma.rentalcontract.update.mockResolvedValue(updatedContract);

      const res = await request(app)
        .put(`/api/rentalcontract/update/${mockRentalContract.id}`)
        .set("Authorization", "Bearer admin_token")
        .send({ status: "expired" });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.status).toBe("expired");
    });
  });

  // DELETE /api/rentalcontract/delete/:rentalcontract_id
  describe("DELETE /api/rentalcontract/delete/:rentalcontract_id", () => {
    it("should delete a rental contract by an admin", async () => {
      prisma.rentalcontract.findUnique.mockResolvedValue(mockRentalContract);
      prisma.rentalcontract.delete.mockResolvedValue(mockRentalContract);

      const res = await request(app)
        .delete(`/api/rentalcontract/delete/${mockRentalContract.id}`)
        .set("Authorization", "Bearer admin_token");

      expect(res.statusCode).toBe(200);
      expect(res.body.message).toMatch(/deleted/i);
    });
  });
});
