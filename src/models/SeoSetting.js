import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

const SeoSetting = sequelize.define(
  'SeoSetting',
  {
    id: {
      type: DataTypes.STRING(64),
      defaultValue: DataTypes.UUIDV4,
      primaryKey: true,
    },
    pagePath: {
      type: DataTypes.STRING(150),
      allowNull: false,
      unique: true,
    },
    pageLabel: {
      type: DataTypes.STRING(150),
      allowNull: false,
      defaultValue: '',
    },
    metaTitle: {
      type: DataTypes.STRING(255),
      defaultValue: '',
    },
    metaDescription: {
      type: DataTypes.TEXT,
      defaultValue: '',
    },
    metaKeywords: {
      type: DataTypes.TEXT,
      defaultValue: '',
    },
    ogImage: {
      type: DataTypes.STRING(500),
      defaultValue: '',
    },
    robots: {
      type: DataTypes.STRING(100),
      defaultValue: 'index, follow',
    },
  },
  {
    tableName: 'seo_settings',
    timestamps: true,
  }
);

SeoSetting.prototype.toJSON = function () {
  const values = { ...this.get() };
  values._id = values.id;
  return values;
};

export default SeoSetting;
