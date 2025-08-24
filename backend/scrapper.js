import pLimit from 'p-limit';
import axios from 'axios';
import * as cheerio from 'cheerio';
import qs from 'qs';
import streamifier from 'streamifier';
import { v2 as cloudinary } from 'cloudinary' 
import { MissingPeople } from './models/missingPeople.js';
import dotenv from 'dotenv';
dotenv.config();    

cloudinary.config({ 
  cloud_name: process.env.CLOUD_NAME_CLOUDINARY, 
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET
});    

const CONCURRENT_PAGES = 2; 
const CONCURRENT_IMAGES = 3; 
const BATCH_SIZE = 50; 
const PAGE_DELAY = 1000; 

// Create concurrency limiters
const pageLimit = pLimit(CONCURRENT_PAGES);
const imageLimit = pLimit(CONCURRENT_IMAGES);

// Global arrays for batch processing
let pendingRecords = [];

// Batch database operations
async function processBatch(batch) {
    try {
        await MissingPeople.insertMany(batch, { ordered: false });
        console.log(`✅ Saved batch of ${batch.length} records`);
    } catch (error) {
        console.error('Batch save error, trying individual saves...');
        for (const person of batch) {
            try {
                await new MissingPeople(person).save();
            } catch (err) {
                console.error(`Failed to save ${person.name}:`, err.message);
            }
        }
    }
}

// Optimized image processing with concurrency
async function processImage(person) {
    return imageLimit(async () => {
        try {
            const relativeImageUrl = person.imageUrl;
            const imageId = relativeImageUrl.split('ImID=')[1]?.split('&')[0] || 'unknown';
            
            // Parallel image download and upload
            const [imageResponse] = await Promise.all([
                axios({
                    method: 'get',
                    url: `https://citizen.mahapolice.gov.in/Citizen/PersonImageHandler.ashx?ImID=${imageId}&langcd=rGgGlAiFprg=&PersonType=mkcqhSd+vTY=`,
                    headers: { 'Cookie': 'ASP.NET_SessionId=ualmf1gut0uftrawz4z5skey' },
                    responseType: 'arraybuffer',
                    timeout: 15000 // Reduced timeout
                })
            ]);

            const cloudinaryResult = await new Promise((resolve, reject) => {
                const uploadStream = cloudinary.uploader.upload_stream(
                    { folder: 'missing-persons', public_id: imageId },
                    (error, result) => result ? resolve(result) : reject(error)
                );
                streamifier.createReadStream(Buffer.from(imageResponse.data)).pipe(uploadStream);
            });

            const [day, month, year] = person.dateOfRegistration.split('/');
            return {
                name: person.nameOfMissingPerson,
                age: person.age,
                district: person.district,
                policeStation: person.policeStation,
                image_url: cloudinaryResult.secure_url,
                date: new Date(`${year}-${month}-${day}`),
                incident_place: person.incidentPlace
            };
        } catch (err) {
            console.error(`⚠️ Image failed for ${person.nameOfMissingPerson}`);
            const [day, month, year] = person.dateOfRegistration.split('/');
            return {
                name: person.nameOfMissingPerson,
                age: person.age,
                district: person.district,
                policeStation: person.policeStation,
                image_url: null,
                date: new Date(`${year}-${month}-${day}`),
                incident_place: person.incidentPlace
            };
        }
    });
}

// Main optimized processing function
async function processAllPages() {
    const totalPages = 200; 
    const pageNumbers = Array.from({length: totalPages}, (_, i) => i + 1);
    
    // Process pages in parallel batches
    for (let i = 0; i < pageNumbers.length; i += CONCURRENT_PAGES) {
        const batch = pageNumbers.slice(i, i + CONCURRENT_PAGES);
        const pagePromises = batch.map(pageNum => processPage(pageNum));
        
        await Promise.allSettled(pagePromises);
        
        // Small delay between batches to avoid overwhelming server
        if (i + CONCURRENT_PAGES < pageNumbers.length) {
            await new Promise(resolve => setTimeout(resolve, PAGE_DELAY));
        }
    }
    
    // Process any remaining records
    if (pendingRecords.length > 0) {
        await processBatch(pendingRecords);
    }
    
    console.log(`🎉 Completed processing all pages!`);
}

// Replace your existing while loop with this function
async function processPage(currentPage) {
    return pageLimit(async () => {
        console.log(`📄 Scraping page ${currentPage}...`);
        
        const data = qs.stringify({
            'ctl00$ScriptManager1': 'ctl00$ContentPlaceHolder1$UpdatePanel2|ctl00$ContentPlaceHolder1$btnSearch',
            '__EVENTTARGET': currentPage > 1 ? 'ctl00$ContentPlaceHolder1$gdvMissingRegistrationdetails' : '',
            '__EVENTARGUMENT': currentPage > 1 ? `Page$${currentPage}` : '',
            '__LASTFOCUS': '',
            '__VIEWSTATE': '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',
            '__VIEWSTATEGENERATOR': 'EFD4CB67',
            '__VIEWSTATEENCRYPTED': '',
            '__PREVIOUSPAGE': 'XujTx0eFl-1Xls-647zrLceNqD9RO3nYZ3Rb-0SWB1cey_N5tcNQm-k8y1oiWXdXDTRz7Meu3fEhK3FLxpJsxCM7xXR9EfDrQm7O6HNqWQPzApbE0',
            '__EVENTVALIDATION': 'NJTyzQsjE5LdLbeDM7gDbm3JO75BzihXrbGHRrefa1xAZgIinagVX7zB+C2x8/493B2y5HeZwRuvId4y9ROUX3jGYD+VK2aAYH38R5+OmkjRFobvrlfmpdJO7PW3vP+RJLaURwlos9hkpgnXBBVbsg81FkfDAKYKn7lpUWNuC32vuXlmW3TvlIM8gB2nxXQYeFiSQDY5dCnX75qiw1uVZzQ0YgYADyi1EQkR0zGUTN/RCdBnCfudeeeOP/XjemVe3+AlivgNxMyrlOngV856zdpwmBVUJXqGDI3YQIwexcHhNcuKEm8fk+SRL5i+SCXIMsOgJo5J6AvGGvzdstQb8paf9c1GkQIJ4U9QyJuPE+uq2yE/beJWOeLGZl2IVcseJBOV+hJ2TQDl4nSmozdwUYrUVOn7eIq7zRJdFhT0HuVACYIW1xD4SWBg7ztuLYgY/2G8xrOUMviaukRXNzNQNYSmoI1zjh/Pjm2nfOsxE43jlfgJb41S4HLhqXW7PLpOhC7Yg2oqnhvx2KfP5XTK3rjn6GtzxFZJwA3+ny5RQ3mVZJvsKCfn3jjjHRbffCBawzmX1NTMzXao0PCR0WaeK4Cln4vPh9V0E/S/rRc0zKD5sk9N/Y59e2FrpE3j4q6X8klD9UocTGJzkEeNLTXCSPl2aSIkPH0aXEIIaYIMnQBr8dDdjUeGvA9NkseGDWcHj0tdmbFLJaN1zzj4+9PSec6mJtnTjKVH9ao262wH9FyvY3AxSRVollzqs7Cc6bWYzS2PruRK/Qp967+HJgwSltMhw3JaoMCOZreDRxG+vFhVw74n2roLdIf3uITnIDu9D2bjR9Z8ReAALAPFJqfPtkT9BQog86z3OvckYCsRpxyOAurq9Hk0jgMoVkE1mTlVrATkKuZWBx+zUgA9FgVk5JLMR5IXoq2qh8rIs8k35XkC3QY5',
            'ctl00$ContentPlaceHolder1$ddlSearch': 'Select',
            'ctl00$ContentPlaceHolder1$txtInput': 'Search Query',
            'ctl00$hdnSessionIdleTime': '',
            'ctl00$hdnUserUniqueId': '',
            'ctl00$ContentPlaceHolder1$txtDateRangeFrom': '01/04/2025',
            'ctl00$ContentPlaceHolder1$meeDateRangeFrom_ClientState': '',
            'ctl00$ContentPlaceHolder1$txtFirstName': '',
            'ctl00$ContentPlaceHolder1$txtDateRangeTo': '20/05/2025',
            'ctl00$ContentPlaceHolder1$meeDateRangeTo_ClientState': '',
            'ctl00$ContentPlaceHolder1$txtMiddleName': '',
            'ctl00$ContentPlaceHolder1$txtAgefrom': 0,
            'ctl00$ContentPlaceHolder1$txtAgeTo': 100,
            'ctl00$ContentPlaceHolder1$txtLastName': '',
            'ctl00$ContentPlaceHolder1$ddlDistrict': '',
            'ctl00$ContentPlaceHolder1$ddlGender': '',
            'ctl00$ContentPlaceHolder1$ucRecordView$ddlPageSize': '0',
            '__ASYNCPOST': 'true',
            'ctl00$ContentPlaceHolder1$btnSearch': currentPage === 1 ? 'Search' : ''
        });

        const config = {
            method: 'post',
            maxBodyLength: Infinity,
            url: 'https://citizen.mahapolice.gov.in/Citizen/MH/SearchView.aspx',
            headers: {
                'sec-ch-ua': '"Chromium";v="130", "Google Chrome";v="130", "Not?A_Brand";v="99"',
                'sec-ch-ua-mobile': '?0',
                'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36',
                'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
                'X-Requested-With': 'XMLHttpRequest',
                'Cookie': 'ASP.NET_SessionId=ualmf1gut0uftrawz4z5skey',
                'Origin': 'https://citizen.mahapolice.gov.in',
                'Referer': 'https://citizen.mahapolice.gov.in/Citizen/MH/SearchView.aspx'
            },
            data: data,
            timeout: 30000
        };

        try {
            const response = await axios.request(config);
            const $ = cheerio.load(response.data);
            
            const missingPersons = [];
            $('table.GridTable tr').each((index, element) => {
                if (index === 0) return; // Skip header
                
                const columns = $(element).find('td');
                const serialNo = columns.eq(0).text().trim();
                const imageUrl = columns.eq(1).find('img').attr('src');
                const dateOfRegistration = columns.eq(2).text().trim();
                const missingPersonName = columns.eq(3).text().trim();
                const age = columns.eq(4).text().trim();
                const incidentPlace = columns.eq(5).text().trim();
                const policeStation = columns.eq(6).text().trim();
                const district = columns.eq(7).text().trim();

                missingPersons.push({
                    srNo: parseInt(serialNo),
                    imageUrl: imageUrl,
                    dateOfRegistration: dateOfRegistration,
                    nameOfMissingPerson: missingPersonName,
                    age: parseInt(age),
                    incidentPlace: incidentPlace,
                    policeStation: policeStation,
                    district: district
                });
            });

            if (missingPersons.length > 0) {
                console.log(`📊 Page ${currentPage}: Found ${missingPersons.length} records`);
                
                // Process images concurrently
                const processedPersons = await Promise.allSettled(
                    missingPersons.map(person => processImage(person))
                );
                
                // Extract successful results
                const validRecords = processedPersons
                    .filter(result => result.status === 'fulfilled')
                    .map(result => result.value);
                
                // Add to pending batch
                pendingRecords.push(...validRecords);
                
                // Save in batches
                if (pendingRecords.length >= BATCH_SIZE) {
                    const batchToSave = pendingRecords.splice(0, BATCH_SIZE);
                    await processBatch(batchToSave);
                }
            }
            
            return missingPersons.length;
            
        } catch (error) {
            console.error(`❌ Error on page ${currentPage}:`, error.message);
            return 0;
        }
    });
}
// Start the scraping process
async function startScraping() {
    console.log('🚀 Starting scraping process...');
    await processAllPages();
    console.log('✅ Scraping completed!');
}

export async function scrapper() {
    try {
        await startScraping();
    } catch (error) {
        console.error('Error during scraping:', error);
    }
}

