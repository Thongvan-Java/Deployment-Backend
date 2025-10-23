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
  room: {
    findUnique: jest.fn(),
    findFirst: jest.fn(),
    findMany: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
    delete: jest.fn(),
  },
  roomtype: {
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


jest.unstable_mockModule("cloudinary", () => ({
  __esModule: true,
  v2: {
    config: jest.fn(),
    uploader: {
      upload: jest.fn().mockResolvedValue({
        secure_url: "http://example.com/room.jpg",
        public_id: "mock_public_id",
      }),
      destroy: jest.fn().mockResolvedValue({ result: "ok" }),
    },
  },
}));


jest.unstable_mockModule("multer-storage-cloudinary", () => ({
  __esModule: true,
  CloudinaryStorage: jest.fn().mockImplementation(() => ({
    _handleFile: jest.fn((req, file, cb) => {
      cb(null, {
        path: "http://example.com/room.jpg",
        filename: "mock_public_id",
      });
    }),
    _removeFile: jest.fn((req, file, cb) => cb(null)),
  })),
}));


const mockCloudinaryUploaderUpload = jest
  .fn()
  .mockResolvedValue({ secure_url: "http://example.com/room.jpg" });

jest.unstable_mockModule("../source/cloudinary/cloudinary.folderImage.js", () => ({
  __esModule: true,
  userStorage: {},
  tenantStorage: {},
  roomTypeStorage: {},
  cloudinary: {
    v2: {
      uploader: { upload: mockCloudinaryUploaderUpload },
    },
  },
}));


jest.unstable_mockModule("multer", () => {
  const mockMulter = jest.fn(() => ({
    single: jest.fn(() => (req, res, next) => {
      if (req.headers["content-type"]?.includes("multipart/form-data")) {
        req.file = {
          path: "http://example.com/room.jpg",
          filename: "mock_public_id",
        };
      }
      return next();
    }),
  }));
  return { __esModule: true, default: mockMulter };
});


jest.unstable_mockModule("../source/cloudinary/deleteCloudinaryImage.js", () => ({
  __esModule: true,
  deleteCloudinaryImage: jest.fn().mockResolvedValue(true),
}));


const { prisma } = await import("../source/model/prisma.js");

describe("🧪 Room Controller API Tests", () => {
  let app;

  const mockRoom = {
    id: "60d5ec49a9a3f22a3c9a3e1c", 
    room_number: "101", 
    floor: 1, 
    room_type_id: "60d5ec49a9a3f22a3c9a3e1d",
    image: "http://example.com/room.jpg",
    status: "available", 
    created_at: new Date().toISOString(), 
    updated_at: new Date().toISOString(), 
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    app = (await import("../server.js")).default;
  });

  
  // describe("POST /api/room/create", () => {
  //   it("should create a new room with an image if admin", async () => {
  //     prisma.room.findFirst.mockResolvedValue(null);
  //     prisma.roomtype.findUnique.mockResolvedValue({ id: "60d5ec49a9a3f22a3c9a3e1d" }); // Mock the room type lookup
  //     prisma.room.create.mockResolvedValue(mockRoom);

  //     const res = await request(app)
  //       .post("/api/room/create")
  //       .set("Authorization", "Bearer admin_token")
  //       .field("room_number", "101")
  //       .field("floor", "1")
  //       .field("room_type_id", "60d5ec49a9a3f22a3c9a3e1d")
  //       .field("status", "available")
  //       .attach("image", Buffer.from("fake image data"), "room.jpg");

  //     expect(res.statusCode).toBe(201);
  //     expect(res.body.data.room_number).toBe(mockRoom.room_number);
  //   });

  //   it("should return 403 for a non-admin user", async () => {
  //     const res = await request(app)
  //       .post("/api/room/create")
  //       .set("Authorization", "Bearer user_token")
  //       .field("room_number", "101")
  //       .field("floor", "1")
  //       .field("room_type_id", "60d5ec49a9a3f22a3c9a3e1d")
  //       .field("status", "available");

  //     expect(res.statusCode).toBe(403);
  //   });
  // });

  
  describe("GET /api/room/getAll", () => {
    it("should return all rooms", async () => {
      prisma.room.findMany.mockResolvedValue([mockRoom]);

      const res = await request(app)
        .get("/api/room/getAll")
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(200);
      expect(Array.isArray(res.body.data)).toBe(true);
    });
  });

 
  describe("GET /api/room/getOne/:id", () => {
    it("should return a single room by ID", async () => {
      prisma.room.findUnique.mockResolvedValue(mockRoom);

      const res = await request(app)
        .get(`/api/room/getOne/${mockRoom.id}`)
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(200);
      expect(res.body.data.id).toBe(mockRoom.id);
    });

    it("should return 404 if room not found", async () => {
      prisma.room.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .get("/api/room/getOne/60d5ec49a9a3f22a3c9a3e1e")
        .set("Authorization", "Bearer user_token");

      expect(res.statusCode).toBe(404);
    });
  });


  describe("PUT /api/room/update/:id", () => {
    it("should update a room if admin", async () => {
      const updatedRoom = { ...mockRoom, room_number: "102" }; 
  
      prisma.room.update.mockResolvedValue(updatedRoom);

      const res = await request(app)
        .put(`/api/room/update/${mockRoom.id}`)
        .set("Authorization", "Bearer admin_token")
        .send({ room_number: "102" }); 

      expect(res.statusCode).toBe(200);
      expect(res.body.data.room_number).toBe("102"); 
    });
  });

  
  describe("DELETE /api/room/delete/:id", () => {
    it("should delete a room if admin", async () => {
      prisma.room.findUnique.mockResolvedValue(mockRoom);
      prisma.room.delete.mockResolvedValue(mockRoom);

      const res = await request(app)
        .delete(`/api/room/delete/${mockRoom.id}`)
        .set("Authorization", "Bearer admin_token");

      expect(res.statusCode).toBe(200);
      expect(res.body.message).toMatch(/deleted/i);
    });

    it("should return 404 if room to delete is not found", async () => {
      prisma.room.findUnique.mockResolvedValue(null);

      const res = await request(app)
        .delete("/api/room/delete/60d5ec49a9a3f22a3c9a3e1e")
        .set("Authorization", "Bearer admin_token");

      expect(res.statusCode).toBe(404);
    });
  });
});
