import mongoose, { Schema } from "mongoose";

const MissingPeopleSchema = new Schema({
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
    policeStation: {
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
    imageUrl: {
        type: String,
        trim: true
    },
    imageLink: {
        type: String,
        trim: true
    },
    cloudinaryPublicId: {
        type: String,
        trim: true
    }
});

export const MissingPeople = mongoose.model("MissingPeople", MissingPeopleSchema);
