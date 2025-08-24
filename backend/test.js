import pLimit from 'p-limit';
import axios from 'axios';
import streamifier from 'streamifier';
import { v2 as cloudinary } from 'cloudinary';
import { MissingPeople } from './models/missingPeople.js';

cloudinary.config({ 
  cloud_name: process.env.CLOUD_NAME_CLOUDINARY, 
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});   

const CONCURRENT_IMAGES = 3; 
const BATCH_SIZE = 100;
const imageLimit = pLimit(CONCURRENT_IMAGES);

let stats = {
    total: 0,
    processed: 0,
    success: 0,
    failed: 0,
    skipped: 0,
    startTime: Date.now()
};

async function processImage(person) {
    return imageLimit(async () => {
        try {
            // Skip if already processed (has imageLink)
            if (person.imageLink) {
                console.log(`⏭️  Skipping ${person.srNo} - Already has imageLink`);
                stats.skipped++;
                return { success: true, skipped: true };
            }

            // Skip if no imageUrl
            if (!person.imageUrl) {
                console.log(`⚠️  Skipping ${person.srNo} - No imageUrl`);
                stats.skipped++;
                return { success: true, skipped: true };
            }

            const relativeImageUrl = person.imageUrl;
            const imageId = relativeImageUrl.split('ImID=')[1]?.split('&')[0];
            
            if (!imageId) {
                console.log(`⚠️  Skipping ${person.srNo} - Cannot extract imageId`);
                stats.failed++;
                return { success: false, error: 'Invalid imageId' };
            }

            console.log(`🔄 Processing ${person.srNo} (${person.nameOfMissingPerson}) - ImageID: ${imageId}`);

            // Download image
            const imageResponse = await axios({
                method: 'get',
                url: `https://citizen.mahapolice.gov.in/Citizen/PersonImageHandler.ashx?ImID=${imageId}&langcd=rGgGlAiFprg=&PersonType=mkcqhSd+vTY=`,
                headers: { 
                    'Cookie': 'ASP.NET_SessionId=uqqkngif4eabrlidczlt11ln',
                    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
                },
                responseType: 'arraybuffer',
                timeout: 20000,
                maxRedirects: 5
            });

            // Check if we got actual image data
            if (!imageResponse.data || imageResponse.data.byteLength < 1000) {
                throw new Error('Invalid or empty image data');
            }

            // Upload to Cloudinary
            const cloudinaryResult = await new Promise((resolve, reject) => {
                const uploadStream = cloudinary.uploader.upload_stream(
                    { 
                        folder: 'missing-persons',
                        public_id: `${person.srNo}_${imageId}`,
                        resource_type: 'image',
                        format: 'jpg',
                        transformation: [
                            { quality: 'auto', fetch_format: 'auto' }
                        ]
                    },
                    (error, result) => {
                        if (error) {
                            reject(error);
                        } else {
                            resolve(result);
                        }
                    }
                );
                streamifier.createReadStream(Buffer.from(imageResponse.data)).pipe(uploadStream);
            });

            // Update database record
            const res = await MissingPeople.findByIdAndUpdate(
                person._id,
                { 
                    $set: { 
                        imageLink: cloudinaryResult.secure_url,
                        cloudinaryPublicId: cloudinaryResult.public_id,
                    }
                },
                { new: true }
            );

            if (!res) {
                console.log(`Failed to update record for ${person.srNo}`);
                return { success: false};
            }

            console.log(`✅ Success ${person.srNo} - Uploaded to: ${cloudinaryResult.secure_url}`);
            stats.success++;
            return { success: true, cloudinaryUrl: cloudinaryResult.secure_url };

        } catch (error) {
            console.error(`❌ Failed ${person.srNo} - ${error.message}`);
            stats.failed++;
            return { success: false, error: error.message };
        } finally {
            stats.processed++;
            
            // Progress reporting
            if (stats.processed % 10 === 0) {
                const elapsed = (Date.now() - stats.startTime) / 1000;
                const rate = stats.processed / elapsed;
                const eta = (stats.total - stats.processed) / rate;
                
                console.log(`📊 Progress: ${stats.processed}/${stats.total} (${((stats.processed/stats.total)*100).toFixed(1)}%) - Rate: ${rate.toFixed(1)}/sec - ETA: ${Math.round(eta/60)}min`);
            }
        }
    });
}

async function processBatch(people) {
    console.log(`🔄 Processing batch of ${people.length} records...`);
    
    const promises = people.map(person => processImage(person));
    const results = await Promise.allSettled(promises);
    
    return results;
}

async function updateImgs() {
    try {
        console.log('🚀 Starting image processing for missing persons database...');
        
        // Get total count
        stats.total = await MissingPeople.countDocuments({});
        console.log(`📋 Total records to process: ${stats.total}`);

        // Process in batches
        let skip = 0;
        
        while (skip < stats.total) {
            console.log(`\n🔄 Processing batch ${Math.floor(skip/BATCH_SIZE) + 1}/${Math.ceil(stats.total/BATCH_SIZE)}`);
            
            const batch = await MissingPeople.find({})
                .select('srNo nameOfMissingPerson imageUrl imageLink')
                .skip(skip)
                .limit(BATCH_SIZE)
                .lean();

            if (batch.length === 0) {
                break;
            }

            await processBatch(batch);
            skip += BATCH_SIZE;

            await new Promise(resolve => setTimeout(resolve, 1000));
        }

        // Final statistics
        const totalTime = (Date.now() - stats.startTime) / 1000;
        console.log('\n🎉 Processing completed!');
        console.log(`📊 Final Statistics:`);
        console.log(`   Total records: ${stats.total}`);
        console.log(`   Processed: ${stats.processed}`);
        console.log(`   Successful: ${stats.success}`);
        console.log(`   Failed: ${stats.failed}`);
        console.log(`   Skipped: ${stats.skipped}`);
        console.log(`   Total time: ${Math.round(totalTime/60)} minutes`);
        console.log(`   Average rate: ${(stats.processed/totalTime).toFixed(2)} records/second`);

    } catch (error) {
        console.error('💥 Fatal error:', error);
        process.exit(1);
    } finally {
        console.log('👋 Database connection closed');
    }
}

export default updateImgs;