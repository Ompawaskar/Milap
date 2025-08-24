import axios from "axios";
import { MissingPeople } from "../models/MissingPeople.js";

export const getWeeklyStats = async (req, res) => {
    try {
        const stats = await MissingPeople.aggregate([
            {
                $match: {
                    dateOfRegistration: {
                        $gte: new Date("2025-04-01T00:00:00Z"),
                        $lt: new Date("2025-06-01T00:00:00Z")
                    }
                }
            },
            {
                $addFields: {
                    isoWeek: {
                        $isoWeek: "$dateOfRegistration"
                    },
                    year: {
                        $year: "$dateOfRegistration"
                    }
                }
            },
            {
                $group: {
                    _id: {
                        week: "$isoWeek",
                        year: "$year"
                    },
                    count: {
                        $sum: 1
                    }
                }
            },
            {
                $sort: {
                    "_id.year": 1,
                    "_id.week": 1
                }
            },
            {
                $project: {
                    _id: 0,
                    week: {
                        $concat: [
                            { $toString: "$_id.year" },
                            "-W",
                            { $toString: "$_id.week" }
                        ]
                    },
                    count: 1
                }
            }
        ]);

        res.status(200).json({
            success: true,
            data: stats.length > 0 ? stats : []
        });

    } catch (error) {
        console.error("Error fetching weekly stats:", error);
        res.status(500).json({
            success: false,
            message: "Error fetching weekly stats",
            error: error.message
        });
    }
}

export const getCardStats = async (req, res) => {
    try {
        const totalMissing = await MissingPeople.countDocuments();
        const childrenMissing = await MissingPeople.countDocuments({ age: { $lt: 18 } });
        const highCrimeDistrict = await MissingPeople.aggregate([
            {
                $group: {
                    _id: '$district',
                    count: { $sum: 1 }
                }
            },
            {
                $sort: { count: -1 }
            },
            {
                $limit: 1
            },
            {
                $project: {
                    _id: 0,
                    district: "$_id",
                    count: 1
                }
            }
        ]);

        res.status(200).json({
            success: true,
            data: {
                totalMissing,
                childrenMissing,
                highCrimeDistrict: highCrimeDistrict.length > 0 ? highCrimeDistrict[0] : { district: "N/A", count: 0 }
            }
        });

    } catch (error) {
        console.error("Error fetching card stats:", error);
        res.status(500).json({
            success: false,
            message: "Error fetching card stats",
            error: error.message
        });
    }
}

export const getDistrictStats = async (req, res) => {
    const districtMap = {
        "Akola": "अकोला",
        "Amravati Rural": "अमरावती ग्रामीण",
        "Amravati City": "अमरावती शहर",
        "Ahilyanagar": "अहिल्यानगर",
        "Kolhapur": "कोल्हापुर",
        "Gadchiroli": "गडचिरोली",
        "Gondia": "गोंदिया",
        "Chandrapur": "चंद्रपुर",
        "Chhatrapati Sambhajinagar City": "छत्रपती संभाजीनगर शहर",
        "Chhatrapati Sambhajinagar Rural": "छत्रपती संभाजीनगर(ग्रामीण)",
        "Jalgaon": "जळगाव",
        "Jalna": "जालना",
        "Thane Rural": "ठाणे ग्रामीण",
        "Thane City": "ठाणे शहर",
        "Dharashiv": "धाराशिव",
        "Dhule": "धुळे",
        "Nandurbar": "नंदुरबार",
        "Navi Mumbai": "नवी मुंबई",
        "Nanded": "नांदेड",
        "Nagpur Rural": "नागपुर ग्रामीण",
        "Nagpur Railway": "नागपुर रेल्‍वे",
        "Nagpur City": "नागपुर शहर",
        "Nashik Rural": "नाशिक ग्रामीण",
        "Nashik City": "नाशिक शहर",
        "Parbhani": "परभणी",
        "Palghar": "पालघर",
        "Pimpri-Chinchwad": "पिंपरी-चिंचवड",
        "Pune Rural": "पुणे ग्रामीण",
        "Pune Railway": "पुणे रेल्‍वे",
        "Pune City": "पुणे शहर",
        "Beed": "बीड",
        "Buldhana": "बुलढाणा",
        "Greater Mumbai City": "बृह्रनमुंबई शहर",
        "Bhandara": "भंडारा",
        "Mira-Bhayandar, Vasai-Virar Commissionerate": "मिरा-भाईदर, वसई-विरार पोलीस आयुक्तालय",
        "Mumbai": "मुंबई रेल्‍वे",
        "Yavatmal": "यवतमाळ",
        "Ratnagiri": "रत्नागिरी",
        "Raigad": "रायगड",
        "Latur": "लातूर",
        "Railway Chhatrapati Sambhajinagar": "लोहमार्ग छत्रपती संभाजीनगर",
        "Wardha": "वर्धा",
        "Washim": "वाशिम",
        "Sangli": "सांगली",
        "Satara": "सातारा",
        "Sindhudurg": "सिंधुदुर्ग",
        "Solapur Rural": "सोलापुर ग्रामीण",
        "Solapur City": "सोलापुर शहर",
        "Hingoli": "हिंगोली"
    };

    const { latitude, longitude} = req.body;

    let currentDistrict = "Unknown";
    const response = await axios.get(`https://nominatim.openstreetmap.org/reverse?lat=${latitude}&lon=${longitude}&format=json&accept-language=en`);
    const address = response.data.address;
    currentDistrict = address.city;
    
    currentDistrict = districtMap[currentDistrict] || currentDistrict;
    console.log("Current District:", currentDistrict);
    
    try {
        const cases = await MissingPeople.find({
            district: currentDistrict !== "Unknown" ? currentDistrict : { $exists: true, $ne: null }
        }).sort({ dateOfRegistration: -1 }).limit(10);

        res.status(200).json({
            success: true,
            data: cases.length > 0 ? cases : []
        });

    } catch (error) {
        console.error("Error fetching district stats:", error);
        res.status(500).json({
            success: false,
            message: "Error fetching district stats",
            error: error.message
        });
    }
}



