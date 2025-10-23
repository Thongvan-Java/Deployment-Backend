
import { SendSuccess, SendCreate, SendError } from "../utils/responseStatus.js";
import { validateData } from "../utils/validateData.js";
import { ResponseMessages } from "../utils/responseMessages.js";
import { getLaosTime } from "../utils/getLaosTime.js";
import { deleteCloudinaryImage } from "../cloudinary/deleteCloudinaryImage.js";
import { prisma } from "../model/prisma.js";
export default class RoomTypeController {

  static async create(req, res) {
  try {
    const { name, description, image: imageFromBody } = req.body;
    const validate = await validateData({ name });

    if (validate.length > 0) {
      return SendError(res, 400, 'BadRequest: ' + validate.join(', '));
    }

    const existingRoomType = await prisma.roomtype.findFirst({ where: { name } });
    if (existingRoomType) {
      return SendError(res, 400, "BadRequest: room type name already exists");
    }

    const laosTime = getLaosTime();
    const image = req.file ? req.file.path : imageFromBody;

    const roomType = await prisma.roomtype.create({
      data: {
        name,
        description,
        created_at: laosTime,
        image,
      },
    });
    return SendCreate(res, ResponseMessages.Success.Insert, roomType);
  } catch (error) {
    return SendError(res, 500, 'ServerInternal', error);
  }
 };

  static async getAll(req, res) {
  try {
    const roomTypes = await prisma.roomtype.findMany();
    return SendSuccess(res, ResponseMessages.Success.SelectAll, roomTypes);
  } catch (error) {
    return SendError(res, 500, 'ServerInternal', error);
  }
 };

  static async getById(req, res) {
    try {
      const { roomtype_id } = req.params;
      if (!roomtype_id || roomtype_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid roomtype_id");
      }
      const roomType = await prisma.roomtype.findUnique({ where: { id: roomtype_id } });
      if (!roomType) {
        return SendError(res, 404, "NotFound: room type");
      }
      return SendSuccess(res, ResponseMessages.Success.SelectOne, roomType);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error);
    }
  };

  static async updateById(req, res) {
    try {
      const { roomtype_id } = req.params;
      if (!roomtype_id || roomtype_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid roomtype_id");
      }
      const { name, description, image: imageFromBody } = req.body;
      const image = req.file ? req.file.path : imageFromBody;
      const laosTime = getLaosTime();
      const updatedRoomType = await prisma.roomtype.update({
        where: { id: roomtype_id },
        data: { 
          name,
          description,
          image,
          updated_at: laosTime,
        },
      });
      return SendSuccess(res, ResponseMessages.Success.Update, updatedRoomType);
    } catch (error) {
      if (error.code === 'P2025') {
        return SendError(res, 404, "NotFound: room type to update");
      }
      return SendError(res, 500, "ServerInternal", error);
    }
  };

  static async delete(req, res) {
  try {
    const { roomtype_id } = req.params;
    if (!roomtype_id || roomtype_id.length !== 24) {
      return SendError(res, 400, "BadRequest: Invalid roomtype_id");
    }
    const roomType = await prisma.roomtype.findUnique({ where: { id: roomtype_id } });
    if (!roomType) {
      return SendError(res, 404, "NotFound: room type");
    }
    await deleteCloudinaryImage(roomType.image);
    const deletedRoomType = await prisma.roomtype.delete({ where: { id: roomtype_id } });
    return SendSuccess(res, ResponseMessages.Success.Delete, deletedRoomType);
  } catch (error) {
    if (error.code === 'P2025') {
      return SendError(res, 404, "NotFound: room type to delete");
    }
    return SendError(res, 500, "ServerInternal", error);
  }
 };

}
