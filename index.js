const express = require("express");
const app = express();

// Middleware to parse JSON bodies
app.use(express.json());

// In-memory storage for products
let products = [];
let nextId = 1;

// ============= ROUTES =============

// GET / - Welcome route
app.get('/', (req, res) => {
    res.json({
        message: "Welcome to Product API",
        endpoints: {
            "GET /": "Welcome message",
            "GET /products": "Get all products",
            "GET /products/:id": "Get single product by ID",
            "POST /products": "Create a new product",
            "POST /products/bulk": "Create multiple products at once",
            "PUT /products/:id": "Update a product",
            "DELETE /products/:id": "Delete a product"
        }
    });
});

// GET /products - Get all products
app.get('/products', (req, res) => {
    res.json({
        success: true,
        count: products.length,
        products: products
    });
});

// GET /products/:id - Get a single product by ID
app.get('/products/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const product = products.find(p => p.id === id);

    if (!product) {
        return res.status(404).json({
            success: false,
            message: `Product with ID ${id} not found`
        });
    }

    res.json({
        success: true,
        product: product
    });
});

// POST /products - Create a new product
app.post('/products', (req, res) => {
    const { name, price, size } = req.body;

    // Validate all required fields together
    const missingFields = [];
    if (!name) missingFields.push('name');
    if (price === undefined || price === null || price === '') missingFields.push('price');
    if (!size) missingFields.push('size');

    if (missingFields.length > 0) {
        return res.status(400).json({
            success: false,
            message: `Missing required fields: ${missingFields.join(', ')}`
        });
    }

    // Validate price is a non-negative number
    if (isNaN(price) || parseFloat(price) < 0) {
        return res.status(400).json({
            success: false,
            message: "Price must be a non-negative number"
        });
    }

    const newProduct = {
        id: nextId++,
        name: name.trim(),
        price: parseFloat(price),
        size: size.trim(),
        createdAt: new Date().toISOString()
    };

    products.push(newProduct);

    res.status(201).json({
        success: true,
        message: "Product created successfully",
        product: newProduct
    });
});

// ✅ FIX: /products/bulk MUST be registered BEFORE /products/:id
// Otherwise Express matches "bulk" as an :id param and this route never runs.
app.post('/products/bulk', (req, res) => {
    const productsArray = req.body.products;

    if (!productsArray) {
        return res.status(400).json({
            success: false,
            message: "Please provide a products array"
        });
    }

    if (!Array.isArray(productsArray)) {
        return res.status(400).json({
            success: false,
            message: "Products must be an array"
        });
    }

    if (productsArray.length === 0) {
        return res.status(400).json({
            success: false,
            message: "Products array cannot be empty"
        });
    }

    const createdProducts = [];
    const errors = [];

    productsArray.forEach((product, index) => {
        const { name, price, size } = product;

        const missingFields = [];
        if (!name) missingFields.push('name');
        if (price === undefined || price === null || price === '') missingFields.push('price');
        if (!size) missingFields.push('size');

        if (missingFields.length > 0) {
            errors.push({ index, product, error: `Missing required fields: ${missingFields.join(', ')}` });
            return;
        }

        if (isNaN(price) || parseFloat(price) < 0) {
            errors.push({ index, product, error: "Price must be a non-negative number" });
            return;
        }

        const newProduct = {
            id: nextId++,
            name: name.trim(),
            price: parseFloat(price),
            size: size.trim(),
            createdAt: new Date().toISOString()
        };

        products.push(newProduct);
        createdProducts.push(newProduct);
    });

    res.status(201).json({
        success: true,
        message: `Created ${createdProducts.length} products successfully`,
        total_created: createdProducts.length,
        total_failed: errors.length,
        created_products: createdProducts,
        errors: errors
    });
});

// PUT /products/:id - Update a product
app.put('/products/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const { name, price, size } = req.body;

    const productIndex = products.findIndex(p => p.id === id);

    if (productIndex === -1) {
        return res.status(404).json({
            success: false,
            message: `Product with ID ${id} not found`
        });
    }

    if (name) products[productIndex].name = name.trim();
    if (size) products[productIndex].size = size.trim();

    if (price !== undefined) {
        if (isNaN(price) || parseFloat(price) < 0) {
            return res.status(400).json({
                success: false,
                message: "Price must be a non-negative number"
            });
        }
        products[productIndex].price = parseFloat(price);
    }

    products[productIndex].updatedAt = new Date().toISOString();

    res.json({
        success: true,
        message: "Product updated successfully",
        product: products[productIndex]
    });
});

// DELETE /products/:id - Delete a product
app.delete('/products/:id', (req, res) => {
    const id = parseInt(req.params.id);
    const productIndex = products.findIndex(p => p.id === id);

    if (productIndex === -1) {
        return res.status(404).json({
            success: false,
            message: `Product with ID ${id} not found`
        });
    }

    const deletedProduct = products[productIndex];
    products.splice(productIndex, 1);

    res.json({
        success: true,
        message: "Product deleted successfully",
        deletedProduct: deletedProduct
    });
});

// Start the server
const PORT = process.env.PORT || 8080;
app.listen(PORT, () => {
    console.log(`🚀 Server is running on http://localhost:${PORT}`);
    console.log(`📝 Test the API using Postman at http://localhost:${PORT}/products`);
    console.log(`✨ Bulk create available at http://localhost:${PORT}/products/bulk`);
});