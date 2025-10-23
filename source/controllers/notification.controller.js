
import { SendSuccess, SendCreate, SendError } from "../utils/responseStatus.js";
import { validateData } from "../utils/validateData.js";
import { ResponseMessages } from "../utils/responseMessages.js";
import { getLaosTime } from "../utils/getLaosTime.js";
import { prisma } from "../model/prisma.js";

export default class NotificationController {

  static async create(req, res) {
    try {
      const { tenant_id, user_id, message, is_read } = req.body;
      const validate = await validateData({ tenant_id, user_id, message });
      if (validate.length > 0) {
        return SendError(res, 400, "BadRequest: " + validate.join(", "));
      }

      const objectIds = { tenant_id, user_id };
      for (const [key, value] of Object.entries(objectIds)) {
        if (!value || value.length !== 24) {
          return SendError(res, 400, `BadRequest: Invalid ${key} format`);
        }
      }

      const notification = await prisma.notification.create({
        data: {
          tenant_id: String(tenant_id),
          user_id: String(user_id),
          message,
          is_read: is_read ?? false,
        },
      });

      return SendCreate(res, ResponseMessages.Success.Insert, notification);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error.message || error);
    }
  }

  static async getAll(req, res) {
    try {
      const notifications = await prisma.notification.findMany();
      return SendSuccess(res, ResponseMessages.Success.SelectAll, notifications);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error);
    }
  }

  static async getById(req, res) {
    try {
      const { notification_id } = req.params;
      if (!notification_id || notification_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid notification_id");
      }

      const notification = await prisma.notification.findUnique({
        where: { id: notification_id },
      });

      if (!notification) {
        return SendError(res, 404, "NotFound: notification");
      }

      return SendSuccess(res, ResponseMessages.Success.SelectOne, notification);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error);
    }
  }

  static async updateById(req, res) {
    try {
      const { notification_id } = req.params;
      if (!notification_id || notification_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid notification_id");
      }

      const { tenant_id, user_id, message, is_read } = req.body;
      const laoTime = getLaosTime();

      const updatedNotification = await prisma.notification.update({
        where: { id: notification_id },
        data: {
          tenant_id,
          user_id,
          message,
          is_read,
          updated_at: laoTime,
        },
      });

      return SendSuccess(res, ResponseMessages.Success.Update, updatedNotification);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error);
    }
  }

  static async delete(req, res) {
    try {
      const { notification_id } = req.params;
      if (!notification_id || notification_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid notification_id");
      }

      const deletedNotification = await prisma.notification.delete({
        where: { id: notification_id },
      });

      return SendSuccess(res, ResponseMessages.Success.Delete, deletedNotification);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error);
    }
  }
}
