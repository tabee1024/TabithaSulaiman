import { createHash } from 'node:crypto';

export const duplicateWindowMs = 30_000;
const limits = { name:80, email:120, title:80, company:100, message:2000 };
const reasons = new Set(['Opportunity','Collaboration','Project Feedback','Mentorship','Networking','Other']);
const required = new Set(['name','email','message']);
const bad = message => Object.assign(new Error(message), { contactValidation:true });

export function validateContact(body) {
    if (!body || typeof body !== 'object' || Array.isArray(body)) throw bad('Please submit valid contact form details.');
    if (body.website !== undefined && (typeof body.website !== 'string' || body.website.trim())) throw bad('Please check your contact form details and try again.');
    const fields = {};
    for (const [key,max] of Object.entries(limits)) {
        const raw = body[key] === undefined && !required.has(key) ? '' : body[key];
        if (typeof raw !== 'string') throw bad(`Please enter a valid ${key}.`);
        const value = raw.trim();
        if (required.has(key) && !value) throw bad('Name, email, and message are required.');
        if (value.length > max) throw bad(`${key} must be ${max} characters or fewer.`);
        // Reject control characters in email headers; allow ordinary multiline message text.
        if (key !== 'message' && /[\x00-\x1f\x7f]/.test(value)) throw bad(`Please enter a valid ${key}.`);
        if (key === 'message' && /[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/.test(value)) throw bad('Please remove unsupported control characters from your message.');
        fields[key] = value;
    }
    fields.email = fields.email.toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(fields.email)) throw bad('Please provide a valid email address.');
    const reason = body.reason === undefined ? 'Other' : body.reason;
    if (typeof reason !== 'string' || !reasons.has(reason.trim())) throw bad('Please select a valid reason for reaching out.');
    fields.reason = reason.trim();
    return fields;
}

export function contactFingerprint(fields) {
    return createHash('sha256').update(JSON.stringify(['name','email','title','company','reason','message'].map(key => fields[key]))).digest('hex');
}

// A unique sparse index on the message itself arbitrates concurrent requests,
// including different API workers. Never expire or delete the actual message.
export function createContactHandler({ ContactMessage, notify, ensureIndex, now = Date.now, logger = console }) {
    return async (request, response) => {
        response.set('Cache-Control','no-store');
        let fields;
        try { fields = validateContact(request.body); }
        catch (error) {
            if (error.contactValidation) return response.status(400).json({status:'error',message:error.message});
            return response.status(400).json({status:'error',message:'Please check your contact form details and try again.'});
        }
        const dedupeKey = contactFingerprint(fields);
        const success = (code, duplicate = false) => response.status(code).json({status:'success',message:duplicate?'Your message was already received.':'Your message was sent successfully.',...(duplicate?{duplicate:true}:{})});
        try {
            await ensureIndex();
            // Release only expired fingerprints, not the messages themselves.
            await ContactMessage.updateMany({dedupeKey,createdAt:{$lte:new Date(now()-duplicateWindowMs)}},{$unset:{dedupeKey:1}},{timestamps:false});
            let saved;
            try { saved = await ContactMessage.create({...fields,dedupeKey}); }
            catch (error) {
                if (error.code !== 11000) throw error;
                // Only acknowledge a duplicate if an actual stored message exists.
                const existing = await ContactMessage.exists({dedupeKey});
                if (existing) return success(200,true);
                throw error;
            }
            // Notification is best effort; persistence is the delivery contract.
            try { await notify(saved); }
            catch { logger.error('Contact notification email failed after message storage.'); }
            return success(201);
        } catch (error) {
            if (error.name === 'ValidationError') return response.status(400).json({status:'error',message:'Please check your contact form details and try again.'});
            logger.error('Contact storage failed.', error.name || 'Error', error.code || '');
            return response.status(500).json({status:'error',message:'Something went wrong while sending your message.'});
        }
    };
}
