import { DataTypes } from 'sequelize';
import { sequelize } from '../config/db.js';

export const Career = sequelize.define(
  'Career',
  {
    id: {
      type: DataTypes.STRING(64),
      primaryKey: true,
      defaultValue: DataTypes.UUIDV4,
    },
    title: {
      type: DataTypes.STRING(255),
      allowNull: false,
    },
    type: {
      type: DataTypes.STRING(64),
      allowNull: false,
      defaultValue: 'FULL TIME',
    },
    location: {
      type: DataTypes.STRING(255),
      allowNull: false,
      defaultValue: 'Chennai, India',
    },
    timing: {
      type: DataTypes.STRING(120),
      allowNull: false,
      defaultValue: '09:30 am - 06:30 pm',
    },
    summary: {
      type: DataTypes.TEXT,
      defaultValue: '',
    },
    description: {
      type: DataTypes.TEXT,
      defaultValue: '',
    },
    responsibilities: {
      type: DataTypes.JSON,
      defaultValue: [],
    },
    requirements: {
      type: DataTypes.JSON,
      defaultValue: [],
    },
    outroText: {
      type: DataTypes.TEXT,
      defaultValue: '',
    },
    order: {
      type: DataTypes.INTEGER,
      defaultValue: 0,
    },
    status: {
      type: DataTypes.ENUM('Draft', 'Published'),
      defaultValue: 'Published',
    },
  },
  {
    tableName: 'careers',
    timestamps: true,
    indexes: [
      { fields: ['status', 'order'] },
    ],
  }
);

Career.prototype.toJSON = function () {
  const values = { ...this.get() };
  values._id = values.id;
  return values;
};

export default Career;
