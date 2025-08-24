import Complaint from '../models/Complaint.js';

export const getComplaints = async (req, res) => {
    try {
        const complaints = await Complaint.find().sort({ date: -1 });
        res.status(200).json({
            success: true,
            data: complaints
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching complaints',
            error: error.message
        });
    }
}

export const getComplaintById = async (req, res) => {
    try {
        const complaint = await Complaint.findById(req.params.id);
        if (!complaint) {
            return res.status(404).json({
                success: false,
                message: 'Complaint not found'
            });
        }
        res.status(200).json({
            success: true,
            data: complaint
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error fetching complaint',
            error: error.message
        });
    }
}

export const createComplaint = async (req, res) => {
    try {
        const newComplaint = new Complaint(req.body);
        await newComplaint.save();
        res.status(201).json({
            success: true,
            data: newComplaint
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error creating complaint',
            error: error.message
        });
    }
}

export const updateComplaint = async (req, res) => {
    try {
        const updatedComplaint = await Complaint.findByIdAndUpdate(req.params.id, req.body, {
            new: true,
            runValidators: true
        }); 
        if (!updatedComplaint) {
            return res.status(404).json({
                success: false,
                message: 'Complaint not found'
            });
        }
        res.status(200).json({
            success: true,
            data: updatedComplaint
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error updating complaint',
            error: error.message
        });
    }
}

export const deleteComplaint = async (req, res) => {
    try {
        const deletedComplaint = await Complaint.findByIdAndDelete(req.params.id);
        if (!deletedComplaint) {
            return res.status(404).json({
                success: false,
                message: 'Complaint not found'
            });
        }

        res.status(200).json({
            success: true,
            message: 'Complaint deleted successfully'
        });
    } catch (error) {
        res.status(500).json({
            success: false,
            message: 'Error deleting complaint',
            error: error.message
        });     
    }
}
