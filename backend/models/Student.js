const mongoose = require("mongoose");

const studentSchema = new mongoose.Schema({

    studentId:{
        type:String,
        unique:true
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

    password:String,

    course:{
        type:String,
        required:true
    },

    year:{
        type:Number,
        required:true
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

},{timestamps:true, strict:false});

module.exports = mongoose.model("Student", studentSchema);
