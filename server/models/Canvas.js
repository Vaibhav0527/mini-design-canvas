import mongoose from 'mongoose';

// Schema for an individual shape or text item on the canvas.
const elementSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: [true, 'Element id is required'],
    },
    type: {
      type: String,
      required: [true, 'Element type is required'],
      enum: ['rect', 'circle', 'text', 'star', 'triangle', 'pencil', 'line', 'image'],
    },
    x: {
      type: Number,
      required: true,
      default: 0,
    },
    y: {
      type: Number,
      required: true,
      default: 0,
    },
    width: {
      type: Number,
      min: [1, 'Width must be at least 1'],
    },
    height: {
      type: Number,
      min: [1, 'Height must be at least 1'],
    },
    radius: {
      type: Number,
      min: [1, 'Radius must be at least 1'],
    },
    innerRadius: { type: Number },
    outerRadius: { type: Number },
    numPoints: { type: Number },
    cornerRadius: { type: Number, default: 0 },
    rotation: {
      type: Number,
      default: 0,
    },
    fill: {
      type: String,
      default: '#2563eb',
    },
    stroke: { type: String, default: '' },
    strokeWidth: { type: Number, default: 0 },
    opacity: { type: Number, default: 1 },
    text: {
      type: String,
    },
    fontSize: {
      type: Number,
      min: [8, 'Font size must be at least 8'],
      max: [200, 'Font size cannot exceed 200'],
    },
    fontFamily: { type: String },
    fontStyle: { type: String },
    align: { type: String },
    // Pencil / line: flat array of relative [x0,y0,x1,y1,...] offsets
    strokeType: { type: String },
    points: { type: [Number], default: undefined },
    // Image: data URL or image source URL
    src: { type: String },
  },
  { _id: false }
);

// Schema for a saved canvas document containing its owner, name, and elements list.
const canvasSchema = new mongoose.Schema(
  {
    ownerId: {
      type: String,
      required: [true, 'Canvas owner is required'],
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Canvas name is required'],
      trim: true,
      minlength: [1, 'Canvas name cannot be empty'],
      maxlength: [100, 'Canvas name cannot exceed 100 characters'],
    },
    elements: {
      type: [elementSchema],
      default: [],
    },
  },
  {
    timestamps: true,
  }
);

const Canvas = mongoose.model('Canvas', canvasSchema);

export default Canvas;
