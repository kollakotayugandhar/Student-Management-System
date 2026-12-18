const mongoose = require("mongoose");

const omitPassword = (_document, value) => {
    delete value.password;
    return value;
};

const generateStudentId = () => `STU${new Date().getFullYear()}-${Date.now()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
const generateRollNumber = () => `ROLL-${new Date().getFullYear()}-${Date.now()}-${Math.random().toString(36).slice(2, 6).toUpperCase()}`;

const studentSchema = new mongoose.Schema({

    studentId:{
        type:String,
        unique:true,
        required:true,
        trim:true,
        default: generateStudentId
    },

    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User"
    },

    name:{
        type:String,
        required:true
    },

    gender:{
        type:String,
        enum:["Male","Female"]
    },

    rollNumber:{
        type:String,
        required:true
    },

    email:{
        type:String,
        trim:true,
        lowercase:true
    },

    password:{
        type:String,
        select:false
    },

    userId:{
        type:mongoose.Schema.Types.ObjectId,
        ref:"User"
    },

    course:{
        type:String,
        required:true
    },

    department:{
        type:String,
        default:""
    },

    year:{
        type:Number,
        required:true
    },

    semester:{
        type:Number,
        default:null
    },

    section:{
        type:String,
        default:"A"
    },

    phone:String,

    address:String,

    photo:String,

    status:{
        type:String,
        enum:["active","inactive"],
        default:"active"
    },

    isOnline:{
        type:Boolean,
        default:false
    },

    lastLoginAt:Date,

    lastLogoutAt:Date,

    feesTotal:{
        type:Number,
        default:0
    },

    feesPaid:{
        type:Number,
        default:0
    },

    pendingFees:{
        type:Number,
        default:0
    }

},{
    timestamps:true,
    strict:false,
    toJSON: { transform: omitPassword },
    toObject: { transform: omitPassword }
});

studentSchema.pre("validate", function() {
    if (!this.studentId || !String(this.studentId).trim()) {
        this.studentId = generateStudentId();
    }
});

studentSchema.statics.generateStudentId = generateStudentId;
studentSchema.statics.generateRollNumber = generateRollNumber;

module.exports = mongoose.model("Student", studentSchema);
