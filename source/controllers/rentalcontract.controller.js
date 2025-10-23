
import { SendSuccess, SendCreate, SendError } from "../utils/responseStatus.js";
import { validateData } from "../utils/validateData.js";
import { ResponseMessages } from "../utils/responseMessages.js";
import { getLaosTime } from "../utils/getLaosTime.js";
import { prisma } from "../model/prisma.js";

export default class RentalContractController {
  
  static async create(req, res) {
    try {
      const {
        tenant_id,
        room_id,
        start_date,
        end_date,
        rent_amount,
        deposit,
        status,
      } = req.body;

      const validate = await validateData({
        tenant_id,
        room_id,
        start_date,
        end_date,
        rent_amount,
        deposit,
        status,
      });

      if (validate.length > 0) {
        return SendError(res, 400, "BadRequest: " + validate.join(", "));
      }

      const startDateObject = new Date(start_date);
      const endDateObject = new Date(end_date);

      if (isNaN(startDateObject.getTime()) || isNaN(endDateObject.getTime())) {
        return SendError(res, 400, "BadRequest: Invalid date format");
      }

      if (!tenant_id || !room_id) {
        return SendError(res, 400, "BadRequest: tenant_id and room_id are required");
      }

      const rentalContract = await prisma.rentalcontract.create({
        data: {
          tenant_id: String(tenant_id),
          room_id: String(room_id),
          start_date: startDateObject,
          end_date: endDateObject,
          rent_amount: Number(rent_amount),
          deposit: Number(deposit),
          status,
          created_at: getLaosTime(),
        },
      });

      return SendCreate(res, ResponseMessages.Success.Insert, rentalContract);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error.message || error);
    }
  }

  static async getAll(req, res) {
    try {
      const rentalContracts = await prisma.rentalcontract.findMany();
      return SendSuccess(res, ResponseMessages.Success.SelectAll, rentalContracts);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error);
    }
  }

  static async getById(req, res) {
    try {
      const { rentalcontract_id } = req.params;
      if (!rentalcontract_id || rentalcontract_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid rentalcontract_id");
      }

      const rentalContract = await prisma.rentalcontract.findUnique({
        where: { id: rentalcontract_id },
      });

      if (!rentalContract) {
        return SendError(res, 404, "NotFound: rental contract");
      }

      return SendSuccess(res, ResponseMessages.Success.SelectOne, rentalContract);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error);
    }
  }

  static async updateById(req, res) {
    try {
      const { rentalcontract_id } = req.params;
      if (!rentalcontract_id || rentalcontract_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid rentalcontract_id");
      }

      const {
        tenant_id,
        room_id,
        start_date,
        end_date,
        rent_amount,
        deposit,
        status,
      } = req.body;

      const updatedRentalContract = await prisma.rentalcontract.update({
        where: { id: rentalcontract_id },
        data: {
          tenant_id,
          room_id,
          start_date: start_date ? new Date(start_date) : undefined,
          end_date: end_date ? new Date(end_date) : undefined,
          rent_amount: rent_amount ? Number(rent_amount) : undefined,
          deposit: deposit ? Number(deposit) : undefined,
          status,
          updated_at: getLaosTime(),
        },
      });

      return SendSuccess(res, ResponseMessages.Success.Update, updatedRentalContract);
    } catch (error) {
      if (error.code === "P2025") {
        return SendError(res, 404, "NotFound: rental contract to update");
      }
      return SendError(res, 500, "ServerInternal", error);
    }
  }

  static async delete(req, res) {
    try {
      const { rentalcontract_id } = req.params;
      if (!rentalcontract_id || rentalcontract_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid rentalcontract_id");
      }

      const deletedRentalContract = await prisma.rentalcontract.delete({
        where: { id: rentalcontract_id },
      });

      return SendSuccess(res, ResponseMessages.Success.Delete, deletedRentalContract);
    } catch (error) {
      if (error.code === "P2025") {
        return SendError(res, 404, "NotFound: rental contract to delete");
      }
      return SendError(res, 500, "ServerInternal", error);
    }
  }
}