import ContactMessage from '../models/ContactMessage.js';
import { sendContactNotification } from '../services/emailService.js';
import { createContactHandler } from '../utils/contactSubmission.mjs';

// Explicitly ensure the index even when production disables Mongoose autoIndex.
// On failure do not accept an unprotected write; a subsequent request can retry.
let indexReady;
function ensureIndex() {
    if (!indexReady) {
        indexReady = ContactMessage.collection.createIndex({dedupeKey:1},{unique:true,sparse:true,name:'contact_dedupe_key'}).catch(error => {
            indexReady = undefined;
            throw error;
        });
    }
    return indexReady;
}
export const createContactMessage = createContactHandler({ContactMessage,notify:sendContactNotification,ensureIndex});
