const fs = require('fs');
const http = require('http');

const DATA_FILE = 'backend/data.json';

function readData(callback) {
    fs.readFile(DATA_FILE, 'utf-8', (err, data) => {
        if (err) return callback(err);
        callback(null, JSON.parse(data || '[]'));
    });
}

function writeData(data, callback) {
    fs.writeFile(DATA_FILE, JSON.stringify(data, null, 2), callback);
}

const server = http.createServer((req, res) => {

    // GET all data
    if (req.url === '/data' && req.method === 'GET') {
        readData((err, data) => {
            if (err) {
                res.writeHead(500, { 'Content-Type': 'application/json' });
                return res.end(JSON.stringify({ error: 'Failed to read data' }));
            }
            res.writeHead(200, { 'Content-Type': 'application/json' });
            res.end(JSON.stringify(data));
        });
    }

    // POST new data
    else if (req.url === '/data' && req.method === 'POST') {
        let body = '';
        req.on('data', chunk => body += chunk);
        req.on('end', () => {
            readData((err, data) => {
                if (err) {
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    return res.end(JSON.stringify({ error: 'Failed to read data' }));
                }

                const newItem = JSON.parse(body);
                if (!newItem.id) {
                    newItem.id = Date.now();
                  }
                data.push(newItem);

                writeData(data, err => {
                    if (err) {
                        res.writeHead(500, { 'Content-Type': 'application/json' });
                        return res.end(JSON.stringify({ error: 'Failed to write data' }));
                    }
                    res.writeHead(201, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify(newItem));
                });
            });
        });
    }

    // PUT update data by id
    else if (req.url.startsWith('/data/') && req.method === 'PUT') {
        const id = parseInt(req.url.split('/')[2]);
        let body = '';

        req.on('data', chunk => body += chunk);
        req.on('end', () => {
            readData((err, data) => {
                const index = data.findIndex(item => item.id === id);
                if (index === -1) {
                    res.writeHead(404, { 'Content-Type': 'application/json' });
                    return res.end(JSON.stringify({ error: 'Item not found' }));
                }

                const updatedItem = { ...data[index], ...JSON.parse(body) };
                data[index] = updatedItem;

                writeData(data, err => {
                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify(updatedItem));
                });
            });
        });
    }

    // DELETE data by id
    else if (req.url.startsWith('/data/') && req.method === 'DELETE') {
        const id = parseInt(req.url.split('/')[2]);

        readData((err, data) => {
            const newData = data.filter(item => item.id !== id);

            if (data.length === newData.length) {
                res.writeHead(404, { 'Content-Type': 'application/json' });
                return res.end(JSON.stringify({ error: 'Item not found' }));
            }

            writeData(newData, err => {
                res.writeHead(200, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ message: 'Deleted successfully' }));
            });
        });
    }

    // 404
    else {
        res.writeHead(404, { 'Content-Type': 'application/json' });
        res.end(JSON.stringify({ error: 'Route not found' }));
    }
});

const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
});
