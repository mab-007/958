const axios = require('axios');

const apiKey = 'sk_staging_9ziTdZzHG78n8vFFFMZsSYj2YjiucwqaB8eFHzt7ohQjaPNZfpLdaQWKH1PFrTzkv9eQn9jp9SSYpxRS5NsFFhjLHLDTsMULoLJp2cUsV1hN3joBgwsBKhCG9ga3tJvzE7Lpng1Sv7uuJLcL1mwZ77LkYBKux3qmEYELxYyGX9v2hRkxpFwXMh5TSNsTKEQu6hfVxo9eNNbnZhCTX8isgy4s';
const url = 'https://staging.crossmint.com/api/2025-06-09/users/email:axiostest@test.com/legal-documents';

axios.put(url, {
  type: 'crossmint-privacy-policy',
  acceptedAt: new Date().toISOString()
}, {
  headers: {
    'X-API-KEY': apiKey,
    'Content-Type': 'application/json'
  }
}).then(res => {
  console.log('Success:', res.data);
}).catch(err => {
  console.log('Error:', err.response?.data || err.message);
});
