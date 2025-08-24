import mongoose, {Schema} from "mongoose";

// Create a schema for the complaints having fields 1. 1. (ImageUrl, Name, Age, Incident Place, District)
const ComplaintsSchema = new Schema({
    srNo: {
        type: Number,
    },  
    nameOfMissingPerson: {
        type: String,
        required: true,
        trim: true
    },
    age: {
        type: Number,
        required: true
    },
    district: {
        type: String,
        trim: true
    },
    dateOfRegistration: {
        type: Date,
    },
    incidentPlace: {
        type: String,
        trim: true
    },
    imageLink: {
        type: String,
        trim: true
    },
    isAccepted: {
        type: Boolean,
        default: false
    },
    isResolved: {
        type: Boolean,
        default: false
    },
    complainerPhoneNo: {
        type: String,   
        required: true,
    }
});

const Complaints = mongoose.model("Complaints", ComplaintsSchema);

export default Complaints;
