
import { SendSuccess, SendCreate, SendError } from "../utils/responseStatus.js";
import { validateData } from "../utils/validateData.js";
import { getLaosTime } from "../utils/getLaosTime.js";
import { ResponseMessages } from "../utils/responseMessages.js";
import { prisma } from "../model/prisma.js";

export default class RoomController {
  
  static async create(req, res) {
    try {
      const { room_number, floor, roomtype_id, status } = req.body;

      const validate = await validateData({ room_number, floor, roomtype_id, status });
      if (validate.length > 0) {
        return SendError(res, 400, "BadRequest: " + validate.join(", "));
      }

      const image = req.file ? req.file.path : undefined;
      const laosTime = getLaosTime();
      const room = await prisma.room.create({
        data: {
          room_number,
          floor: Number(floor),
          roomtype_id: String(roomtype_id),
          image,
          status,
          created_at: laosTime,
        },
      });

      return SendCreate(res, ResponseMessages.Success.Insert, room);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error);
    }
  }

  static async getAll(req, res) {
    try {
      const rooms = await prisma.room.findMany();
      return SendSuccess(res, ResponseMessages.Success.SelectAll, rooms);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error);
    }
  }

  static async getById(req, res) {
    try {
      const { room_id } = req.params;
      if (!room_id || room_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid room_id");
      }

      const room = await prisma.room.findUnique({ where: { id: room_id } });
      if (!room) {
        return SendError(res, 404, "NotFound: room");
      }

      return SendSuccess(res, ResponseMessages.Success.SelectOne, room);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error);
    }
  }

  static async getOnlyStatus(req, res) {
    try {
      const rooms = await prisma.room.findMany({
        select: { id: true, status: true },
      });
      return SendSuccess(res, ResponseMessages.Success.SelectAll, rooms);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error);
    }
  }

  static async updateById(req, res) {
    try {
      const { room_id } = req.params;
      if (!room_id || room_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid room_id");
      }

      const { room_number, floor, roomtype_id, status } = req.body;
      const laosTime = getLaosTime();

      const updatedRoom = await prisma.room.update({
        where: { id: room_id },
        data: {
          room_number,
          floor: floor !== undefined ? Number(floor) : undefined,
          roomtype_id: roomtype_id !== undefined ? String(roomtype_id) : undefined,
          status,
          updated_at: laosTime,
        },
      });

      return SendSuccess(res, ResponseMessages.Success.Update, updatedRoom);
    } catch (error) {
      if (error.code === "P2025") {
        return SendError(res, 404, "NotFound: room to update");
      }
      return SendError(res, 500, "ServerInternal", error);
    }
  }

  static async delete(req, res) {
    try {
      const { room_id } = req.params;
      if (!room_id || room_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid room_id");
      }

      const room = await prisma.room.findUnique({ where: { id: room_id } });
      if (!room) {
        return SendError(res, 404, "NotFound: room to delete");
      }

      const deletedRoom = await prisma.room.delete({ where: { id: room_id } });
      return SendSuccess(res, ResponseMessages.Success.Delete, deletedRoom);
    } catch (error) {
      if (error.code === "P2025") {
        return SendError(res, 404, "NotFound: room to delete");
      }
      return SendError(res, 500, "ServerInternal", error);
    }
  }
}
