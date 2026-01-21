const express = require('express');
const multer = require('multer');
const path = require('path');

const app = express();

// Configure storage for checklist image uploads
const upload = multer({ dest: 'uploads/' });

app.use(express.json());

// --- 1. METADATA CONFIGURATION ---
const APP_CONFIG = {
  custName: 'Reon Energy',
  ticketFields: [
    {
      fieldName: 'Status',
      man: 0,
      fieldType: 'text',
      fieldDataType: 'string',
      disable: true,
      zenFieldId: '19258710906905',
    },
    {
      fieldName: 'Priority',
      man: 1,
      fieldType: 'dropdown',
      fieldDataType: 'string',
      options: ['Low', 'Normal', 'High', 'Urgent'],
      zenFieldId: '360039331934',
    },
    {
      fieldName: 'Expense Amount',
      man: 0,
      fieldType: 'numberInput',
      fieldDataType: 'integer',
      zenFieldId: '360039331935',
    },
    {
      fieldName: 'Description',
      man: 1,
      fieldType: 'textarea',
      fieldDataType: 'string',
      zenFieldId: '19258710906906',
    },
    {
      fieldName: 'Check List',
      man: 0,
      fieldType: 'cl-Select',
      fieldDataType: 'string',
      zenFieldId: '360039331999',
    },
  ],
  approverFields: [
    {
      appId: 'L1',
      zenFieldId: '441234567890',
      fieldName: 'L1 Approver Name',
      disable: true,
    },
    {
      appId: 'L1',
      zenFieldId: '441234567891',
      fieldName: 'L1 Approval Time',
      disable: true,
    },
    {
      appId: 'L2',
      zenFieldId: '441234567892',
      fieldName: 'L2 Approver Name',
      disable: true,
    },
    {
      appId: 'L2',
      zenFieldId: '441234567893',
      fieldName: 'L2 Approval Time',
      disable: true,
    },
  ],
  formFields: [
    { fieldName: 'Start Date', man: 1, fieldType: 'dateTime', zenFieldId: '360039332000' },
    { fieldName: 'End Date', man: 1, fieldType: 'dateTime', zenFieldId: '360039332001' },
    {
      fieldName: 'Completion Notes',
      man: 1,
      fieldType: 'textarea',
      zenFieldId: '360039332002',
    },
  ],
  workflow: {
    states: {
      default: { btn: { save: 'draft', submit: 'pending approval l1' } },
      draft: { btn: { save: 'draft', submit: 'pending approval l1' } },
      approved: { submissionForm: { btn: { submit: 'completed' } } },
      'pending approval l1': { btn: { approve: 'approved', reject: 'reject approval l1' } },
      'pending approval l2': { btn: { approve: 'approved', reject: 'reject approval l2' } },
      completed: { submissionForm: true },
    },
    wf: [
      { cond: { Priority: 'High' }, approver: { 1: 'l1', 2: 'l2' } },
      { cond: { 'Expense Amount': '5000' }, approver: { 1: 'l1' } },
    ],
  },
};

// --- 2. CHECKLIST TEMPLATES ---
const CHECKLIST_TEMPLATES = [
  {
    title: 'Generator Maintenance',
    cl: [
      { q: 'Check oil level', type: 'text', man: 1 },
      { q: 'Check coolant level', type: 'yes_no', man: 1 },
      { q: 'Take photo of meter reading', type: 'image', man: 1 },
    ],
  },
  {
    title: 'Site Inspection',
    cl: [
      {
        q: 'Perimeter Fence Condition',
        type: 'dropdown',
        options: ['Good', 'Damaged', 'Need Repair'],
        man: 1,
      },
      { q: 'Gate Lock Functionality', type: 'yes_no', man: 1 },
    ],
  },
];

// --- 3. SAMPLE TICKET DATA ---
const TICKETS = [
  {
    ticketId: 'TK-1001',
    currentStatus: 'draft',
    data: [
      { zenFieldId: '19258710906905', value: 'draft' },
      { zenFieldId: '360039331934', value: 'Normal' },
      { zenFieldId: '360039331935', value: 1200 },
      { zenFieldId: '19258710906906', value: 'Standard servicing required.' },
      { zenFieldId: '360039331999', value: 'Generator Maintenance' },
    ],
  },
  {
    ticketId: 'TK-7862',
    currentStatus: 'approved',
    data: [
      { zenFieldId: '19258710906905', value: 'approved' },
      { zenFieldId: '360039331934', value: 'High' },
      { zenFieldId: '360039331935', value: 6500 },
      {
        zenFieldId: '360039331999',
        value: {
          title: 'Generator Maintenance',
          completedAt: '2025-12-23T14:30:00Z',
          responses: [
            { q: 'Check oil level', type: 'text', value: 'Refilled to 100%' },
            { q: 'Check coolant level', type: 'yes_no', value: true },
            { q: 'Take photo of meter reading', type: 'image', value: 'local_uri_placeholder.jpg' },
          ],
        },
      },
    ],
  },
];

// --- 4. API ENDPOINTS ---
// Fetch app configuration (Meta-data)
app.get('/api/config', (req, res) => {
  console.log('Fetching App Configuration...');
  res.json(APP_CONFIG);
});

// Fetch all checklist templates
app.get('/api/checklists', (req, res) => {
  console.log('Fetching Checklist Templates...');
  res.json({ list: CHECKLIST_TEMPLATES });
});

// Fetch sample tickets
app.get('/api/tickets', (req, res) => {
  console.log('Fetching Sample Tickets...');
  res.json(TICKETS);
});

// POST API - Sync/Submit Ticket with Checklist Data and Image
// Candidate must send 'ticket_json' and 'checklist_image'
app.post('/api/tickets/submit', upload.single('checklist_image'), (req, res) => {
  try {
    const payload = JSON.parse(req.body.ticket_json);
    const image = req.file;

    console.log('--- NEW SUBMISSION RECEIVED ---');
    console.log('Ticket ID:', payload.ticketId);
    console.log('New Status:', payload.currentStatus);
    console.log('Full Data Payload:', JSON.stringify(payload.data, null, 2));

    if (image) {
      console.log('Image Received:', image.originalname);
      console.log('Image Size:', (image.size / 1024 / 1024).toFixed(2), 'MB');
    } else {
      console.log('No Image attached to this submission.');
    }

    // Simulate random server failure to test Offline-First logic
    if (Math.random() > 0.85) {
      console.log('FAILED: Simulating random 500 error.');
      return res
        .status(500)
        .json({ error: 'Internal Server Error. Please use Offline Sync.' });
    }

    res.status(200).json({ success: true, message: 'Ticket synced successfully.' });
  } catch (error) {
    console.error('Error processing submission:', error);
    res.status(400).json({ error: 'Invalid Request Format' });
  }
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log('=========================================');
  console.log('Spark-WFM Mock Server running at:');
  console.log(`http://localhost:${PORT}`);
  console.log('=========================================');
});
