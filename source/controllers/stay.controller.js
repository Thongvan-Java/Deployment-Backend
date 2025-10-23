import { SendSuccess, SendCreate, SendError } from "../utils/responseStatus.js";
import { validateData } from "../utils/validateData.js";
import { ResponseMessages } from "../utils/responseMessages.js";
import { getLaosTime } from "../utils/getLaosTime.js";
import { prisma } from "../model/prisma.js";

export default class StayController {
  
  static async create(req, res) {
    try {
      const { tenant_id, room_id, check_in, check_out, status } = req.body;

      const validate = await validateData({ tenant_id, room_id, check_in, check_out, status });
      if (validate.length > 0) {
        return SendError(res, 400, "BadRequest: " + validate.join(", "));
      }

      if (!tenant_id || tenant_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid tenant_id format");
      }

      if (!room_id || room_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid room_id format");
      }

      const checkInDate = new Date(check_in);
      const checkOutDate = new Date(check_out);

      if (isNaN(checkInDate.getTime()) || isNaN(checkOutDate.getTime())) {
        return SendError(res, 400, "BadRequest: Invalid date format for check_in or check_out");
      }

      if (checkOutDate <= checkInDate) {
        return SendError(res, 400, "BadRequest: check_out must be after check_in");
      }

      const laoTime = getLaosTime();
      const stay = await prisma.stay.create({
        data: {
          tenant_id: String(tenant_id),
          room_id: String(room_id),
          check_in: checkInDate,
          check_out: checkOutDate,
          status,
          created_at: laoTime,
          updated_at: laoTime,
        },
      });

      return SendCreate(res, ResponseMessages.Success.Insert, stay);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error.message || error);
    }
  }

  static async getAll(req, res) {
    try {
      const stays = await prisma.stay.findMany();
      return SendSuccess(res, ResponseMessages.Success.SelectAll, stays);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error);
    }
  }

  static async getById(req, res) {
    try {
      const { stay_id } = req.params;
      if (!stay_id || stay_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid stay_id");
      }

      const stay = await prisma.stay.findUnique({ where: { id: stay_id } });
      if (!stay) {
        return SendError(res, 404, "NotFound: stay");
      }

      return SendSuccess(res, ResponseMessages.Success.SelectOne, stay);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error);
    }
  }

  static async updateById(req, res) {
    try {
      const { stay_id } = req.params;
      if (!stay_id || stay_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid stay_id");
      }

      const { tenant_id, room_id, check_in, check_out, status } = req.body;

      const updatedStay = await prisma.stay.update({
        where: { id: stay_id },
        data: {
          tenant_id,
          room_id,
          check_in: check_in ? new Date(check_in) : undefined,
          check_out: check_out ? new Date(check_out) : undefined,
          status,
        },
      });

      return SendSuccess(res, ResponseMessages.Success.Update, updatedStay);
    } catch (error) {
      if (error.code === "P2025") {
        return SendError(res, 404, "NotFound: stay to update");
      }
      return SendError(res, 500, "ServerInternal", error);
    }
  }

  static async delete(req, res) {
    try {
      const { stay_id } = req.params;
      if (!stay_id || stay_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid stay_id");
      }

      const deletedStay = await prisma.stay.delete({ where: { id: stay_id } });
      return SendSuccess(res, ResponseMessages.Success.Delete, deletedStay);
    } catch (error) {
      if (error.code === "P2025") {
        return SendError(res, 404, "NotFound: stay to delete");
      }
      return SendError(res, 500, "ServerInternal", error);
    }
  }
}
