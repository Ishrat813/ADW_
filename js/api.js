// Google Apps Script API adapter. Set apiUrl in js/config.js after deploying the Apps Script web app.
window.StoreAPI={
 async request(action,payload={}){const url=window.STORE_CONFIG.apiUrl;if(!url)throw new Error('The store backend has not been configured yet. The owner must add the Google Apps Script Web App URL in js/config.js.');const body={action,...payload};const response=await fetch(url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify(body)});if(!response.ok)throw new Error('Server request failed ('+response.status+'). Please try again.');const data=await response.json();if(!data.ok)throw new Error(data.error||'The request could not be completed.');return data;},
 async getProducts(){try{const d=await this.request('listProducts');return d.products||[]}catch(e){console.warn(e.message);return window.DEMO_PRODUCTS||[]}},
 async submitOrder(order){return this.request('createOrder',{order})}
};