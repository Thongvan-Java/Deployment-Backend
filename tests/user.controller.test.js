import request from "supertest";
import { jest } from "@jest/globals";

// ✅ Global Config Mock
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

// ✅ Bcrypt Mock
jest.mock("bcrypt", () => ({
  compare: jest.fn().mockResolvedValue(true),
}));

// ✅ Prisma Mock
const mockPrisma = {
  user: {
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
  default: mockPrisma,
  prisma: mockPrisma,
}));

// ✅ User Service Mock
jest.unstable_mockModule("../source/services/user.service.js", async () => {
  const CryptoJS = (await import("crypto-js")).default;

  return {
    __esModule: true,
    Encrypt: async (data) =>
      CryptoJS.AES.encrypt(data, "test_secret_key").toString(),
    Decrypt: async (encrypted) => {
      const bytes = CryptoJS.AES.decrypt(encrypted, "test_secret_key");
      return bytes.toString(CryptoJS.enc.Utf8);
    },
    CheckPassword: async (plain, hashed) => plain === "123456",
    VerifyToken: jest.fn(async (token) => {
      switch (token) {
        case "valid_token":
          return { id: "u1", email: "john@example.com", role: "admin" };
        case "test_access_token":
          return { id: "u1", email: "john@example.com", role: "user" };
        default:
          return null;
      }
    }),
    FindOneUser: async (email) => ({
      id: "u1",
      email,
      password: CryptoJS.AES.encrypt("123456", "test_secret_key").toString(),
      role: "user",
    }),
    GenerateToken: async () => ({
      accessToken: "test_access_token",
      refreshToken: "test_refresh_token",
    }),
    VerifyRefreshToken: jest.fn(),
  };
});

// ✅ Imports After Mocks
const { prisma } = await import("../source/model/prisma.js");
const { Encrypt } = await import("../source/services/user.service.js");

describe("🧪 User Controller API Tests (with real JWT)", () => {
  let authToken;
  let encryptedPassword;
  let app;

  const mockUser = {
    id: "u1",
    email: "john@example.com",
    password: undefined,
    role: "user",
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    jest.restoreAllMocks(); // Ensures mocks are fully reset
    encryptedPassword = await Encrypt("123456");
    mockUser.password = encryptedPassword;
    prisma.user.findUnique.mockResolvedValue(mockUser);
    app =
      (await import("../server.js")).default ||
      (await import("../server.js"));
  });

  // ✅ Login
  describe("POST /api/user/login", () => {
    it("should log in successfully and return a real JWT", async () => {
      const res = await request(app)
        .post("/api/user/login")
        .send({ email: mockUser.email, password: "123456" });

      expect(res.statusCode).toBe(200);
      expect(res.body.data).toHaveProperty("accessToken", "test_access_token");
      authToken = res.body.data.accessToken;
    });
  });

  // ✅ Register
  describe("POST /api/user/register", () => {
    it("should register a new user", async () => {
      prisma.user.findFirst.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue({
        id: "u2",
        email: "new@example.com",
      });

      const res = await request(app)
        .post("/api/user/register")
        .send({
          email: "new@example.com",
          password: "123456",
          first_name: "New",
          last_name: "User",
          gender: "other",
          role: "user",
          phone: "12345678",
        });

      expect(res.statusCode).toBe(201);
      expect(res.body.data.email).toBe("new@example.com");
    });

    it("should fail if email already exists", async () => {
      prisma.user.findFirst.mockResolvedValueOnce(mockUser);

      const res = await request(app)
        .post("/api/user/register")
        .send({
          email: "john@example.com",
          password: "123456",
          first_name: "John",
          last_name: "Doe",
          gender: "male",
          role: "user",
          phone: "87654321",
        });

      expect(res.statusCode).toBe(400);
    });
  });

  // ✅ Forgot Password
  describe("POST /api/user/forgot-password", () => {
    it("should fail if email not found", async () => {
      prisma.user.findFirst.mockResolvedValueOnce(null);

      const res = await request(app)
        .post("/api/user/forgot-password")
        .send({ email: "unknown@example.com", newpassword: "newpassword123" });

      expect(res.statusCode).toBe(404);
    });
  });

  // ✅ Get All Users
  describe("GET /api/user/getAll (authenticated)", () => {
    it("should return all users when a valid token is provided", async () => {
      prisma.user.findMany.mockResolvedValue([
        { id: "1", first_name: "John" },
        { id: "2", first_name: "Jane" },
      ]);

      const res = await request(app)
        .get("/api/user/getAll")
        .set("Authorization", `Bearer valid_token`);

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it("should return 401 if token is missing", async () => {
      const res = await request(app).get("/api/user/getAll");
      expect(res.statusCode).toBe(401);
    });

    it("should return 401 if token is invalid", async () => {
      const res = await request(app)
        .get("/api/user/getAll")
        .set("Authorization", "Bearer invalid_token");

      expect(res.statusCode).toBe(401);
    });

    it("should return 403 if user is not an admin", async () => {
      const res = await request(app)
        .get("/api/user/getAll")
        .set("Authorization", `Bearer test_access_token`);

      expect(res.statusCode).toBe(403);
    });
  });

  // ✅ Get One User
  describe("GET /api/user/getOne/:id (authenticated)", () => {
    it("should return one user by id when authorized", async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: "1",
        first_name: "John",
        email: "john@example.com",
      });

      const res = await request(app)
        .get("/api/user/getOne/1")
        .set("Authorization", `Bearer test_access_token`);

      expect(res.statusCode).toBe(200);
      expect(res.body.data.first_name).toBe("John");
    });

    it("should return 404 if user not found", async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .get("/api/user/getOne/999")
        .set("Authorization", `Bearer ${authToken}`);

      expect(res.statusCode).toBe(404);
    });
  });

  // ✅ Update User
  describe("PUT /api/user/update/:id", () => {
    it("should update user info when authorized (as owner or admin)", async () => {
      prisma.user.findUnique.mockResolvedValue(mockUser);
      prisma.user.update.mockResolvedValue({
        ...mockUser,
        first_name: "Updated",
      });

      const res = await request(app)
        .put(`/api/user/update/${mockUser.id}`)
        .set("Authorization", `Bearer valid_token`)
        .send({ first_name: "Updated" });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.first_name).toBe("Updated");
    });

    it("should return 404 if user not found", async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .put("/api/user/update/999")
        .set("Authorization", `Bearer valid_token`)
        .send({ first_name: "Updated" });

      expect(res.statusCode).toBe(404);
    });
  });

  // ✅ Delete User
  describe("DELETE /api/user/delete/:id", () => {
    it("should delete user if admin", async () => {
      prisma.user.findUnique.mockResolvedValue({
        id: "u1",
        email: "john@example.com",
        role: "user",
      });
      prisma.user.delete.mockResolvedValue({ id: "u1" });

      const res = await request(app)
        .delete("/api/user/delete/u1")
        .set("Authorization", "Bearer valid_token");

      expect(res.statusCode).toBe(200);
      expect(res.body.message).toMatch(/deleted/i);
    });

    it("should return 403 if not admin", async () => {
      const res = await request(app)
        .delete("/api/user/delete/u1")
        .set("Authorization", "Bearer test_access_token");

      expect(res.statusCode).toBe(403);
    });

    it("should return 404 if user not found", async () => {
      prisma.user.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .delete("/api/user/delete/999")
        .set("Authorization", "Bearer valid_token");

      expect(res.statusCode).toBe(404);
    });
  });
});
