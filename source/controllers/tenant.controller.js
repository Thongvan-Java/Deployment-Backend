import { SendSuccess, SendCreate, SendError } from "../utils/responseStatus.js";
import { validateData } from "../utils/validateData.js";
import { getLaosTime } from "../utils/getLaosTime.js";
import { deleteCloudinaryImage } from "../cloudinary/deleteCloudinaryImage.js";
import { ResponseMessages } from "../utils/responseMessages.js";
import { prisma } from "../model/prisma.js";

export default class TenantController {
  
  static async create(req, res) {
    try {
      const {
        first_name,
        last_name,
        gender,
        email,
        phone,
        dob,
        profile: profileFromBody,
      } = req.body;

      const profile = req.file ? req.file.path : profileFromBody;

      const validate = await validateData({
        first_name,
        last_name,
        gender,
        email,
        phone,
      });

      if (validate.length > 0) {
        return SendError(res, 400, `${ResponseMessages.Error.BadRequest}: ${validate.join(", ")}`);
      }

      const existingEmail = await prisma.tenant.findFirst({ where: { email } });
      const existingPhone = await prisma.tenant.findFirst({
        where: { phone: phone ? String(phone) : null },
      });

      let duplicateMsg = [];
      if (existingEmail) duplicateMsg.push("email");
      if (existingPhone) duplicateMsg.push("phone");

      if (duplicateMsg.length > 0) {
        return SendError(res, 400, "Already exists: " + duplicateMsg.join(", "));
      }

      const laosTime = getLaosTime();
      const tenant = await prisma.tenant.create({
        data: {
          first_name,
          last_name,
          gender,
          email,
          phone,
          dob: dob ? new Date(dob) : null,
          profile,
          created_at: laosTime,
        },
      });

      return SendCreate(res, ResponseMessages.Success.Insert, tenant);
    } catch (error) {
      return SendError(res, 500, ResponseMessages.Error.ServerInternal, { error: error.message });
    }
  }

  static async getAll(req, res) {
    try {
      const tenants = await prisma.tenant.findMany();
      return SendSuccess(res, ResponseMessages.Success.SelectAll, tenants);
    } catch (error) {
      return SendError(res, 500, "Server internal error.", { error: error.message });
    }
  }

  static async getById(req, res) {
    try {
      const { tenant_id } = req.params;
      if (!tenant_id || tenant_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid tenant_id");
      }

      const tenant = await prisma.tenant.findUnique({ where: { id: tenant_id } });
      if (!tenant) {
        return SendError(res, 404, "NotFound: tenant");
      }

      return SendSuccess(res, ResponseMessages.Success.SelectOne, tenant);
    } catch (error) {
      return SendError(res, 500, ResponseMessages.Error.ServerInternal, { error: error.message });
    }
  }

  static async updateById(req, res) {
    try {
      const { tenant_id } = req.params;
      if (!tenant_id || tenant_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid tenant_id");
      }

      const {
        first_name,
        last_name,
        gender,
        email,
        phone,
        dob,
        profile: profileFromBody,
      } = req.body;

      const laosTime = getLaosTime();
      const currentTenant = await prisma.tenant.findUnique({ where: { id: tenant_id } });

      if (!currentTenant) {
        return SendError(res, 404, `${ResponseMessages.Error.NotFound}: tenant`);
      }

      const profile =
        req.file ? req.file.path : profileFromBody || (currentTenant && currentTenant.profile);

      const updatedTenant = await prisma.tenant.update({
        where: { id: tenant_id },
        data: {
          first_name,
          last_name,
          gender,
          email,
          phone,
          dob: dob ? new Date(dob) : currentTenant?.dob,
          profile,
          updated_at: laosTime,
        },
      });

      return SendSuccess(res, ResponseMessages.Success.Update, updatedTenant);
    } catch (error) {
      return SendError(res, 500, ResponseMessages.Error.ServerInternal, { error: error.message });
    }
  }

  static async delete(req, res) {
    try {
      const { tenant_id } = req.params;
      if (!tenant_id || tenant_id.length !== 24) {
        return SendError(res, 400, "BadRequest: Invalid tenant_id");
      }

      const tenant = await prisma.tenant.findUnique({ where: { id: tenant_id } });
      if (!tenant) {
        return SendError(res, 404, "NotFound: tenant");
      }

      await deleteCloudinaryImage(tenant.profile);
      const deletedTenant = await prisma.tenant.delete({ where: { id: tenant_id } });

      return SendSuccess(res, ResponseMessages.Success.Delete, deletedTenant);
    } catch (error) {
      return SendError(res, 500, ResponseMessages.Error.ServerInternal, { error: error.message });
    }
  }
}
