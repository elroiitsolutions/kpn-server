import Career from '../models/Career.js';
import { uploadToCloudinary } from '../middlewares/upload.js';

export const getCareers = async (req, res, next) => {
  try {
    const where = {};
    if (req.query.status && req.query.status !== 'All') {
      where.status = req.query.status;
    } else if (!req.headers.authorization && req.query.all !== 'true') {
      where.status = 'Published';
    }

    const careers = await Career.findAll({
      where,
      order: [
        ['order', 'ASC'],
        ['createdAt', 'DESC'],
      ],
    });

    res.status(200).json({
      success: true,
      count: careers.length,
      data: careers,
    });
  } catch (error) {
    next(error);
  }
};

export const getCareerById = async (req, res, next) => {
  try {
    const career = await Career.findByPk(req.params.id);
    if (!career) return res.status(404).json({ success: false, message: 'Career position not found' });
    res.status(200).json({ success: true, data: career });
  } catch (error) {
    next(error);
  }
};

export const createCareer = async (req, res, next) => {
  try {
    const career = await Career.create(req.body);
    res.status(201).json({ success: true, data: career });
  } catch (error) {
    next(error);
  }
};

export const updateCareer = async (req, res, next) => {
  try {
    const career = await Career.findByPk(req.params.id);
    if (!career) return res.status(404).json({ success: false, message: 'Career position not found' });
    await career.update(req.body);
    res.status(200).json({ success: true, data: career });
  } catch (error) {
    next(error);
  }
};

export const deleteCareer = async (req, res, next) => {
  try {
    const career = await Career.findByPk(req.params.id);
    if (!career) return res.status(404).json({ success: false, message: 'Career position not found' });
    await career.destroy();
    res.status(200).json({ success: true, message: 'Career position deleted' });
  } catch (error) {
    next(error);
  }
};

export const uploadCareerResume = async (req, res, next) => {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'Please attach a resume file (PDF, DOC, or DOCX).' });
    }
    const result = await uploadToCloudinary(req.file.buffer, 'resumes', req.file.originalname);
    res.status(200).json({
      success: true,
      url: result.url,
      publicId: result.publicId,
    });
  } catch (error) {
    next(error);
  }
};
