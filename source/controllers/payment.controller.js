
import { SendSuccess, SendCreate, SendError } from "../utils/responseStatus.js";
import { validateData } from "../utils/validateData.js";
import { ResponseMessages } from "../utils/responseMessages.js";
import { getLaosTime } from "../utils/getLaosTime.js";
import { prisma } from "../model/prisma.js";

export default class PaymentController {

  static async create(req, res) {
    try {
      const {
        tenant_id,
        user_id,
        stay_id,
        amount,
        payment_date,
        method,
        status
      } = req.body;

      const validate = await validateData({ tenant_id, user_id, stay_id, amount, payment_date, method, status });
      if (validate.length > 0) {
        return SendError(res, 400, "BadRequest: " + validate.join(", "));
      }

      const objectIds = { tenant_id, user_id, stay_id };
      for (const [key, value] of Object.entries(objectIds)) {
        if (!value || value.length !== 24) {
          return SendError(res, 400, `BadRequest: Invalid ${key} format`);
        }
      }

      const paymentDateObject = new Date(payment_date);
      if (isNaN(paymentDateObject.getTime())) {
        return SendError(res, 400, "BadRequest: Invalid payment_date format");
      }

      const amountNumber = Number(amount);
      if (isNaN(amountNumber) || amountNumber < 0) {
        return SendError(res, 400, "BadRequest: Invalid amount");
      }

      const laoTime = getLaosTime();
      const payment = await prisma.payment.create({
        data: {
          tenant_id: String(tenant_id),
          user_id: String(user_id),
          stay_id: String(stay_id),
          amount: amountNumber,
          payment_date: paymentDateObject,
          method,
          status,
          created_at: laoTime,
          updated_at: laoTime,
        },
      });

      return SendCreate(res, ResponseMessages.Success.Insert, payment);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error.message || error);
    }
  }

  static async getAll(req, res) {
    try {
      const payments = await prisma.payment.findMany();
      return SendSuccess(res, ResponseMessages.Success.SelectAll, payments);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error);
    }
  }

  static async getById(req, res) {
    try {
      const { payment_id } = req.params;
      if (!payment_id || payment_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid payment_id");
      }

      const payment = await prisma.payment.findUnique({ where: { id: payment_id } });
      if (!payment) {
        return SendError(res, 404, "NotFound: payment");
      }

      return SendSuccess(res, ResponseMessages.Success.SelectOne, payment);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error);
    }
  }

  static async updateById(req, res) {
    try {
      const { payment_id } = req.params;
      if (!payment_id || payment_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid payment_id");
      }

      const {
        tenant_id,
        user_id,
        stay_id,
        amount,
        payment_date,
        method,
        status
      } = req.body;

      const laosTime = getLaosTime();
      const updatedPayment = await prisma.payment.update({
        where: { id: payment_id },
        data: {
          tenant_id,
          user_id,
          stay_id,
          amount,
          payment_date,
          method,
          status,
          updated_at: laosTime
        },
      });

      return SendSuccess(res, ResponseMessages.Success.Update, updatedPayment);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error);
    }
  }

  static async delete(req, res) {
    try {
      const { payment_id } = req.params;
      if (!payment_id || payment_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid payment_id");
      }

      const deletedPayment = await prisma.payment.delete({ where: { id: payment_id } });
      return SendSuccess(res, ResponseMessages.Success.Delete, deletedPayment);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error);
    }
  }
}