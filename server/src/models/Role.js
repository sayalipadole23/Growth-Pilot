import mongoose from 'mongoose';

const roleSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      enum: ['ADMIN', 'USER'],
      required: true,
      unique: true,
      uppercase: true,
    },
    description: { type: String, default: '' },
    permissions: [{ type: String }],
  },
  { timestamps: true, collection: 'roles' }
);

export default mongoose.model('Role', roleSchema);
