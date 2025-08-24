import express from 'express'
import cors from 'cors'
import mongoose from 'mongoose';
import dotenv from 'dotenv'
import statsRouter from './routes/statsRoutes.js';

dotenv.config();
const app = express();

app.use(cors());
app.use(express.json());
app.use(express.urlencoded({extended: true}));

app.use('/api/v1/stats', statsRouter);

// scrapper().then(() => {
//     console.log("Success");  
// }).catch((err) => {
//     console.log("Error in Scrapping", err);  
// })

mongoose.connect(process.env.MONGODB_URI).then((res) => {
    app.listen(4000, () => {
        console.log("Listening on PORT 4000");  
    });
}).catch((err) => {
    console.log("Error in connecting DB", err);    
})


