const mysql = require('mysql');

// Create the connection to the MySQL server 
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '' 
});

// Connect to the MySQL server
db.connect(function(err) {
    if (err) {
        throw err;
    }
    console.log('Successful connection to MySQL server');

    // Create the database
    createDatabase();
});

// Function to create the database
const createDatabase = () => {
    const createDbQuery = 'CREATE DATABASE IF NOT EXISTS recipeapplicationdb';
    
    db.query(createDbQuery, (err, result) => {
        if (err) throw err;
        console.log('Database created or already exists');

        // Switch to the newly created database
        db.changeUser({ database: 'recipeapplicationdb' }, (err) => {
            if (err) throw err;
            console.log('Using database: recipeapplicationdb');

            // Create the tables
            createTables();
        });
    });
};

// Function to create tables
const createTables = () => {
    const createUsersTable = `
        CREATE TABLE IF NOT EXISTS users (
            user_id INT PRIMARY KEY AUTO_INCREMENT,
            username VARCHAR(50) NOT NULL UNIQUE,
            password VARCHAR(255) NOT NULL,
            email VARCHAR(100) NOT NULL UNIQUE,
            role ENUM('admin', 'user') NOT NULL
        );
    `;

    const createCategoriesTable = `
        CREATE TABLE IF NOT EXISTS categories (
            category_id INT PRIMARY KEY AUTO_INCREMENT,
            category_name VARCHAR(50) NOT NULL UNIQUE
        );
    `;

    const createRecipesTable = `
        CREATE TABLE IF NOT EXISTS recipes (
            recipe_id INT PRIMARY KEY AUTO_INCREMENT,
            user_id INT NOT NULL,
            recipe_name VARCHAR(100) NOT NULL,
            preparation_time INT,
            cook_time INT,
            image_url VARCHAR(255),
            description TEXT,
            ingredients TEXT,
            instructions TEXT NOT NULL,
            category_id INT NOT NULL,
            FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
            FOREIGN KEY (category_id) REFERENCES categories(category_id)
        );
    `;

    const createCommentsTable = `
        CREATE TABLE IF NOT EXISTS comments (
            comment_id INT PRIMARY KEY AUTO_INCREMENT,
            recipe_id INT NOT NULL,
            user_id INT NOT NULL,
            comment TEXT NOT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            FOREIGN KEY (recipe_id) REFERENCES recipes(recipe_id) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
        );
    `;

    const createIngredientsTable = `
        CREATE TABLE IF NOT EXISTS ingredients (
            ingredient_id INT PRIMARY KEY AUTO_INCREMENT,
            recipe_id INT NOT NULL,
            ingredient_name VARCHAR(100) NOT NULL,
            FOREIGN KEY (recipe_id) REFERENCES recipes(recipe_id) ON DELETE CASCADE
        );
    `;

    const createRatingsTable = `
        CREATE TABLE IF NOT EXISTS ratings (
            rating_id INT PRIMARY KEY AUTO_INCREMENT,
            recipe_id INT NOT NULL,
            user_id INT NOT NULL,
            rating INT NOT NULL CHECK (rating BETWEEN 1 AND 5),
            FOREIGN KEY (recipe_id) REFERENCES recipes(recipe_id) ON DELETE CASCADE,
            FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
        );
    `;

    // Execute the table creation queries in sequence
    db.query(createUsersTable, (err, result) => {
        if (err) throw err;
        console.log('Users table created');

        db.query(createCategoriesTable, (err, result) => {
            if (err) throw err;
            console.log('Categories table created');

            db.query(createRecipesTable, (err, result) => {
                if (err) throw err;
                console.log('Recipes table created');

                db.query(createCommentsTable, (err, result) => {
                    if (err) throw err;
                    console.log('Comments table created');

                    db.query(createIngredientsTable, (err, result) => {
                        if (err) throw err;
                        console.log('Ingredients table created');

                        db.query(createRatingsTable, (err, result) => {
                            if (err) throw err;
                            console.log('Ratings table created');
                            db.end(); // Close the connection
                        });
                    });
                });
            });
        });
    });
};
