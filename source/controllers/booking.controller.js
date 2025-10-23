
import { SendSuccess, SendCreate, SendError } from "../utils/responseStatus.js";
import { validateData } from "../utils/validateData.js";
import { getLaosTime } from "../utils/getLaosTime.js";
import { prisma } from "../model/prisma.js";
import { ResponseMessages } from "../utils/responseMessages.js";

export default class BookingController {

  static async create(req, res) {
    try {
      const {
        tenant_id,
        room_id,
        booking_date,
        status
      } = req.body;

      const validate = await validateData({ tenant_id, room_id, booking_date, status });
      if (validate.length > 0) {
        return SendError(res, 400, "BadRequest: " + validate.join(", "));
      }

      if (!tenant_id || tenant_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid tenant_id format");
      }

      if (!room_id || room_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid room_id format");
      }

      const bookingDateObject = new Date(booking_date);
      if (isNaN(bookingDateObject.getTime())) {
        return SendError(res, 400, "BadRequest: Invalid booking_date format");
      }

      const now = new Date();
      if (bookingDateObject < now) {
        return SendError(res, 400, "BadRequest: booking_date cannot be in the past");
      }

      const laoTime = getLaosTime();
      const booking = await prisma.booking.create({
        data: {
          tenant_id: String(tenant_id),
          room_id: String(room_id),
          booking_date: bookingDateObject,
          status,
          created_at: laoTime,
          updated_at: laoTime
        },
      });

      return SendCreate(res, ResponseMessages.Success.Insert, booking);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error.message || error);
    }
  }

  static async getAll(req, res) {
    try {
      const bookings = await prisma.booking.findMany();
      return SendSuccess(res, ResponseMessages.Success.SelectAll, bookings);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error);
    }
  }

  static async getById(req, res) {
    try {
      const { booking_id } = req.params;
      if (!booking_id || booking_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid booking_id");
      }

      const booking = await prisma.booking.findUnique({ where: { id: booking_id } });
      if (!booking) {
        return SendError(res, 404, "NotFound: booking");
      }

      return SendSuccess(res, ResponseMessages.Success.SelectOne, booking);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error);
    }
  }

  static async updateById(req, res) {
    try {
      const { booking_id } = req.params;
      if (!booking_id || booking_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid booking_id");
      }

      const {
        tenant_id,
        room_id,
        booking_date,
        status
      } = req.body;

      const laosTime = getLaosTime();
      const updatedBooking = await prisma.booking.update({
        where: { id: booking_id },
        data: {
          tenant_id,
          room_id,
          booking_date,
          status,
          updated_at: laosTime
        },
      });

      return SendSuccess(res, ResponseMessages.Success.Update, updatedBooking);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error);
    }
  }

  static async delete(req, res) {
    try {
      const { booking_id } = req.params;
      if (!booking_id || booking_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid booking_id");
      }

      const deletedBooking = await prisma.booking.delete({ where: { id: booking_id } });
      return SendSuccess(res, ResponseMessages.Success.Delete, deletedBooking);
    } catch (error) {
      return SendError(res, 500, "ServerInternal", error);
    }
  }
}
