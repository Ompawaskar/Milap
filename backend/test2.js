import qs from 'qs';
import axios from 'axios';
import * as cheerio from 'cheerio';
import { MissingPeople } from './models/missingPeople.js';

function parseAjaxResponse(responseText) {
    const parts = responseText.split('|');
    const result = {
        viewState: null,
        eventValidation: null,
        previousPage: null,
        html: null
    };

    for (let i = 0; i < parts.length; i++) {
        if (parts[i] === 'hiddenField' && i + 2 < parts.length) {
            const fieldName = parts[i + 1];
            const fieldValue = parts[i + 2];

            if (fieldName === '__VIEWSTATE') {
                result.viewState = fieldValue;
            } else if (fieldName === '__EVENTVALIDATION') {
                result.eventValidation = fieldValue;
            } else if (fieldName === '__PREVIOUSPAGE') {
                result.previousPage = fieldValue;
            }
        } else if (parts[i] === 'updatePanel' && i + 2 < parts.length) {
            result.html = parts[i + 2];
        }
    }

    return result;
}

function delay(ms) {
    return new Promise(resolve => setTimeout(resolve, ms));
}

function parseMissingPersons(html) {
    const $ = cheerio.load(html);
    const missingPersons = [];

    $('table.GridTable tr').each((index, element) => {
        if (index === 0) return; // Skip header row

        const columns = $(element).find('td');
        const serialNo = columns.eq(0).text().trim();
        const imageUrl = columns.eq(1).find('img').attr('src');
        const dateOfRegistration = columns.eq(2).text().trim();
        const missingPersonName = columns.eq(3).text().trim();
        const age = columns.eq(4).text().trim();
        const incidentPlace = columns.eq(5).text().trim();
        const policeStation = columns.eq(6).text().trim();
        const district = columns.eq(7).text().trim();

        if (serialNo) {
            missingPersons.push({
                srNo: parseInt(serialNo) || 0,
                imageUrl: imageUrl,
                dateOfRegistration: dateOfRegistration,
                nameOfMissingPerson: missingPersonName,
                age: parseInt(age) || 0,
                incidentPlace: incidentPlace,
                policeStation: policeStation,
                district: district
            });
        }
    });

    return missingPersons;
}

async function getInitialPage() {
    const data = qs.stringify({
        'ctl00$ScriptManager1': 'ctl00$ContentPlaceHolder1$UpdatePanel2|ctl00$ContentPlaceHolder1$gdvMissingRegistrationdetails',
        '__EVENTTARGET': '',
        '__EVENTARGUMENT': '',
        '__LASTFOCUS': '',
        '__VIEWSTATE': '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',
        '__VIEWSTATEGENERATOR': 'EFD4CB67',
        '__VIEWSTATEENCRYPTED': '',
        '__PREVIOUSPAGE': 'qkuZoUdpmMtmQT-cPhALC868HlyvQr_nWQ2r8zZXio1r0BanuOBDLc7asc6s9QrH2y7ECvsr133sK94CBRcEaQieH8Pz0FvSmHG0o_x6BGjHantS0',
        '__EVENTVALIDATION': 'c2+mfhul+wE4cqcVH/PcKA43GRuwVvBW5SO+pIGkrp5Qig5mHuo3dbAwli/ZVAwx0HIBwgvl7c8nuYEMO+TgaGt8H0b5oqtoR3j3b2BZRh/FVjpOP64IAotyDBIRpx7wC5a/OKOcfnD/LdNiwvc0ohfVxeSKr7gVQU3H1vAesuSQyVz2IpUq4Lr2Jn3HV1bc2PyY2MUTbtdz1tG2F1UbVIsJ5rP8PSeoR32JHaOcZsOGqJf7PnpmaSVuwtUN5wejd5o7fkwpV9KGvMwzf+9tZv9Ttsdtkbx/ECuORjrNuIFpRrMNt18FKQHPMsOTIG52REN98DAcbbFb9BAZg0y7GHr7/JJcfBn7i+J2go4Ifxt/F/HeptHWe84o1yXFNi9CHlXY4HrBVXfPCSslbrDNHsO8F2YnPXbCNf6VdPWJbDC2HmAFvwqfpyv8rgxTdOskC4RH/su3PDjSEkOpdhIwOfHs2FfZBKAZP/dVn8iTk9ajDH8Rvt0b2phZlKDGQTV6lWKD0fkadl8Dpy/a8CE2W3KBRpY4p+hZ95FlWXttegojPDfmXQGtk1qLpkLb848mteIasGnQZTw2eJ3BjzFGZGIHA45+8vmVJOgzozrIvK0UApciUUSRGGo93sNI27z/4wyL4MbDJdajJhg0vdj3HkWLUOI6KG+TrA1tS7Jg18sh4yInXM8FzoMmZq8ZiBqlAWvUQ08vPKC+Nuai8DV1bmBd/kcJpy4Uyh5vSQQ4YSPFd7IG20qJ5D7GRT4h58udboYzvGN9AjYk2OBDqDx60QxB7/SI0tl/Wj2tfUrmXfJ+pavkas277kAkSWBgpX0HJcWJOdiuCEiHsqxQnuQMeIS8u1lFdutRBdmLoY2EuxnzePoA59f4gtOd9w+u7mekI/CyoEHOunSKbOCIowmp5p5tDk8GF2qEbJgeGqv2ycbxKJKQ',
        'ctl00$ContentPlaceHolder1$ddlSearch': 'Select',
        'ctl00$ContentPlaceHolder1$txtInput': 'Search Query',
        'ctl00$hdnSessionIdleTime': '',
        'ctl00$hdnUserUniqueId': '',
        'ctl00$ContentPlaceHolder1$txtDateRangeFrom': '1/04/2025',
        'ctl00$ContentPlaceHolder1$meeDateRangeFrom_ClientState': '',
        'ctl00$ContentPlaceHolder1$txtFirstName': '',
        'ctl00$ContentPlaceHolder1$txtDateRangeTo': '25/05/2025',
        'ctl00$ContentPlaceHolder1$meeDateRangeTo_ClientState': '',
        'ctl00$ContentPlaceHolder1$txtMiddleName': '',
        'ctl00$ContentPlaceHolder1$txtAgefrom': '',
        'ctl00$ContentPlaceHolder1$txtAgeTo': '',
        'ctl00$ContentPlaceHolder1$txtLastName': '',
        'ctl00$ContentPlaceHolder1$ddlDistrict': '',
        'ctl00$ContentPlaceHolder1$ddlGender': '',
        'ctl00$ContentPlaceHolder1$ucRecordView$ddlPageSize': '0',
        '__ASYNCPOST': 'true',
        'ctl00$ContentPlaceHolder1$btnSearch': 'Search'
    });

    const config = {
        method: 'post',
        url: 'https://citizen.mahapolice.gov.in/Citizen/MH/SearchView.aspx',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            'X-Requested-With': 'XMLHttpRequest',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36',
            'Cookie': 'ASP.NET_SessionId=1g3qbdiibklqy0yl34cr5flu',
            'Origin': 'https://citizen.mahapolice.gov.in',
            'Referer': 'https://citizen.mahapolice.gov.in/Citizen/MH/SearchView.aspx'
        },
        data: data,
        timeout: 30000
    };

    const response = await axios.request(config);
    return response.data;
}

async function getPageWithAjax(pageNumber, viewStateData) {
    const data = qs.stringify({
        'ctl00$ScriptManager1': 'ctl00$ContentPlaceHolder1$UpdatePanel2|ctl00$ContentPlaceHolder1$gdvMissingRegistrationdetails',
        '__EVENTTARGET': 'ctl00$ContentPlaceHolder1$gdvMissingRegistrationdetails',
        '__EVENTARGUMENT': `Page$${pageNumber}`,
        '__LASTFOCUS': '',
        '__VIEWSTATE': viewStateData.viewState,
        '__VIEWSTATEGENERATOR': viewStateData.viewStateGenerator || 'EFD4CB67',
        '__VIEWSTATEENCRYPTED': '',
        '__PREVIOUSPAGE': viewStateData.previousPage,
        '__EVENTVALIDATION': viewStateData.eventValidation,
        'ctl00$ContentPlaceHolder1$ddlSearch': 'Select',
        'ctl00$ContentPlaceHolder1$txtInput': 'Search Query',
        'ctl00$hdnSessionIdleTime': '',
        'ctl00$hdnUserUniqueId': '',
        'ctl00$ContentPlaceHolder1$txtDateRangeFrom': '1/04/2025',
        'ctl00$ContentPlaceHolder1$meeDateRangeFrom_ClientState': '',
        'ctl00$ContentPlaceHolder1$txtFirstName': '',
        'ctl00$ContentPlaceHolder1$txtDateRangeTo': '25/05/2025',
        'ctl00$ContentPlaceHolder1$meeDateRangeTo_ClientState': '',
        'ctl00$ContentPlaceHolder1$txtMiddleName': '',
        'ctl00$ContentPlaceHolder1$txtAgefrom': '',
        'ctl00$ContentPlaceHolder1$txtAgeTo': '',
        'ctl00$ContentPlaceHolder1$txtLastName': '',
        'ctl00$ContentPlaceHolder1$ddlDistrict': '',
        'ctl00$ContentPlaceHolder1$ddlGender': '',
        'ctl00$ContentPlaceHolder1$ucRecordView$ddlPageSize': '0',
        '__ASYNCPOST': 'true'
    });

    const config = {
        method: 'post',
        url: 'https://citizen.mahapolice.gov.in/Citizen/MH/SearchView.aspx',
        headers: {
            'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
            'X-Requested-With': 'XMLHttpRequest',
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36',
            'Cookie': 'ASP.NET_SessionId=1g3qbdiibklqy0yl34cr5flu',
            'Origin': 'https://citizen.mahapolice.gov.in',
            'Referer': 'https://citizen.mahapolice.gov.in/Citizen/MH/SearchView.aspx'
        },
        data: data,
        timeout: 30000
    };

    const response = await axios.request(config);
    return response.data;
}

async function scrapeFirst100Pages() {
    const allData = [];
    let currentViewState = null;
    let successfulPages = 0;
    let consecutiveErrors = 0;
    const maxConsecutiveErrors = 3;
    const delayBetweenRequests = 2000;

    console.log('🚀 Starting to scrape first 100 pages...\n');

    try {
        // Step 1: Get initial page (page 1)
        console.log('📄 Fetching page 1 (initial search)...');
        const initialResponse = await getInitialPage();
        const initialParsed = parseAjaxResponse(initialResponse);

        if (!initialParsed.html) {
            throw new Error('Could not parse initial response');
        }

        const page1Data = parseMissingPersons(initialParsed.html);
        if (page1Data.length === 0) {
            throw new Error('No data found on page 1 - check your search parameters');
        }

        allData.push(...page1Data);
        console.log(`✅ Page 1: Found ${page1Data.length} records`);
        successfulPages++;

        // Update ViewState for next requests
        currentViewState = {
            viewState: initialParsed.viewState,
            eventValidation: initialParsed.eventValidation,
            previousPage: initialParsed.previousPage,
            viewStateGenerator: 'EFD4CB67'
        };

        // Step 2: Scrape pages 2-200
        for (let pageNum = 2; pageNum <= 200; pageNum++) {
            try {
                console.log(`📄 Fetching page ${pageNum}...`);

                // Add delay to be respectful to the server
                await delay(delayBetweenRequests);

                const pageResponse = await getPageWithAjax(pageNum, currentViewState);
                const pageParsed = parseAjaxResponse(pageResponse);

                if (!pageParsed.html) {
                    console.log(`⚠️  Page ${pageNum}: Could not parse response - might be end of data`);
                    break;
                }

                const pageData = parseMissingPersons(pageParsed.html);

                if (pageData.length === 0) {
                    console.log(`⚠️  Page ${pageNum}: No data found - reached end of results`);
                    break;
                }

                pageData.forEach(entry => {
                    const [day, month, year] = entry.dateOfRegistration.split('/');
                    entry.dateOfRegistration = new Date(`${year}-${month}-${day}`);
                });


                const res = await MissingPeople.insertMany(pageData, { ordered: false });
                if (res.length === 0) {
                    console.log(`⚠️  Page ${pageNum}: No new records to save`);
                }

                console.log(`✅ Page ${pageNum}: Found ${pageData.length} records (Total: ${allData.length})`);
                successfulPages++;
                consecutiveErrors = 0;

                // Update ViewState for next request
                if (pageParsed.viewState) {
                    currentViewState.viewState = pageParsed.viewState;
                }
                if (pageParsed.eventValidation) {
                    currentViewState.eventValidation = pageParsed.eventValidation;
                }
                if (pageParsed.previousPage) {
                    currentViewState.previousPage = pageParsed.previousPage;
                }


            } catch (error) {
                consecutiveErrors++;
                console.error(`❌ Error on page ${pageNum}:`, error.message);

                if (consecutiveErrors >= maxConsecutiveErrors) {
                    console.log(`💥 Stopping after ${maxConsecutiveErrors} consecutive errors`);
                    break;
                }

                console.log(`⏳ Waiting longer before retry... (${consecutiveErrors}/${maxConsecutiveErrors})`);
                await delay(delayBetweenRequests * 2); // Wait longer after error
            }
        }

    } catch (error) {
        console.error('💥 Fatal error in scraping process:', error.message);
    }

    console.log('\n📊 SCRAPING COMPLETED!');
    console.log(`✅ Successfully scraped ${successfulPages} pages`);
    console.log(`📝 Total records collected: ${allData.length}`);

    return allData;
}

export { scrapeFirst100Pages };
