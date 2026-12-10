import SeoSetting from '../models/SeoSetting.js';

function normalizePath(rawPath) {
  if (!rawPath || typeof rawPath !== 'string') return '/';
  const trimmed = rawPath.trim();
  if (!trimmed || trimmed === '/') return '/';
  const withSlash = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  return withSlash.replace(/\/+$/, '') || '/';
}

export const getAllSeo = async (req, res, next) => {
  try {
    const items = await SeoSetting.findAll({
      order: [['pagePath', 'ASC']],
    });
    res.status(200).json({
      success: true,
      count: items.length,
      data: items,
    });
  } catch (error) {
    next(error);
  }
};

export const getSeoByPath = async (req, res, next) => {
  try {
    const pagePath = normalizePath(String(req.query.path || '/'));
    const item = await SeoSetting.findOne({ where: { pagePath } });
    res.status(200).json({
      success: true,
      data: item || null,
    });
  } catch (error) {
    next(error);
  }
};

export const upsertSeo = async (req, res, next) => {
  try {
    const { pagePath: rawPath, pageLabel, metaTitle, metaDescription, metaKeywords, ogImage, robots } = req.body;
    if (!rawPath || typeof rawPath !== 'string' || !rawPath.trim()) {
      return res.status(400).json({ success: false, message: 'pagePath is required.' });
    }

    const pagePath = normalizePath(rawPath);
    const payload = {
      pagePath,
      pageLabel: (pageLabel || pagePath).trim(),
      metaTitle: (metaTitle || '').trim(),
      metaDescription: (metaDescription || '').trim(),
      metaKeywords: (metaKeywords || '').trim(),
      ogImage: (ogImage || '').trim(),
      robots: (robots || 'index, follow').trim(),
    };

    const existing = await SeoSetting.findOne({ where: { pagePath } });
    if (existing) {
      await existing.update(payload);
      return res.status(200).json({ success: true, data: existing });
    }

    const created = await SeoSetting.create(payload);
    return res.status(201).json({ success: true, data: created });
  } catch (error) {
    next(error);
  }
};

export const deleteSeo = async (req, res, next) => {
  try {
    const item = await SeoSetting.findByPk(req.params.id);
    if (!item) {
      return res.status(404).json({ success: false, message: 'SEO entry not found.' });
    }
    await item.destroy();
    res.status(200).json({ success: true, message: 'SEO entry deleted.' });
  } catch (error) {
    next(error);
  }
};
