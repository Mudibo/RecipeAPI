const express = require('express');
const querystring = require('querystring');
const fs = require('fs');
const mysql = require('mysql');
const path = require('path');
const bcrypt = require('bcryptjs');
const session = require('express-session');
const crypto = require('crypto');

// Initialize the Express app
const app = express();
app.use(express.urlencoded({ extended: true }));
app.use(express.json());

// Set up the database connection
const db = mysql.createConnection({
    host: 'localhost',
    user: 'root',
    password: '',
    database: 'recipeapplicationdb'
});

// Connect to the MySQL server
db.connect((err) => {
    if (err) {
        console.error('Error connecting to MySQL:', err);
        throw err;
    }
    console.log('Connected to the MySQL server');
});
//Middleware to check if user is authenticated
function isAuthenticated(req,res,next){
    if(req.session.userId){
        return next();
    }
    res.redirect('/login');
}

// Configure sessions
app.use(session({
    secret: 'yourSecretKey',
    resave: false,
    saveUninitialized: false,
}));
// Serve static files
app.use('/css', express.static(path.join(__dirname, '../Styling')));
app.use('/images', express.static(path.join(__dirname, '../Images')));
app.use('/background-images', express.static(path.join(__dirname, '../Backgrounds')));
app.use('/js', express.static(path.join(__dirname, '../JavascriptFiles')))

//Setting EJS as the view engine
app.set('views', path.join(__dirname, 'Views')); 
app.set('view engine', 'ejs');

// Routes for pages
app.get('/', (req, res) => {
    res.sendFile(path.join(__dirname, '../Pages/index.html'));
});

app.get('/register', (req, res) => {
    res.sendFile(path.join(__dirname, '../Forms/register.html'));
});

app.get('/login', (req, res) => {
    res.sendFile(path.join(__dirname, '../Forms/login.html'));
});
app.get('/add-recipe', isAuthenticated, (req,res) => {
    res.sendFile(path.join(__dirname, '../Forms/addRecipe.html'));
});
app.get('/about-us', (req,res) =>{
    res.sendFile(path.join(__dirname, '../Pages/aboutus.html'));
});
//Get Route to load the edit form for a specific recipe
app.get('/recipes/edit/:id', isAuthenticated, (req,res) =>{
    const recipeId = req.params.id;
    const userId = req.session.userId;
    //Fetch the recipe to ensure the user is the creator
    const selectQuery = 'SELECT * FROM recipes WHERE recipe_id = ? AND user_id = ?';
    db.query(selectQuery, [recipeId, userId], (err, results) => {
        if(err){
            console.error('Error fetching recipe', err);
            return res.status(500).json({error:'Error fetching recipe'});
        }
        if(results.length === 0){
            return res.status(403).json({error:'Recipe not found'});
        }
        res.render('editRecipe', {recipe:results[0]});
    })
})

//Route to display the user's presonal dashboard
app.get('/dashboard', isAuthenticated, (req,res) => {
    const userId = req.session.userId;
    const selectQuery = 'SELECT * FROM recipes WHERE user_id = ? ';
    db.query(selectQuery, [userId], (err,results)=>{
        if(err){
            console.error('Error fetching user recipes:',err);
            return res.status(500).json({error: 'Error fetching recipes'});
        }
        //Render dashboard.ejs with user's recipes
        res.render('dashboard', {recipes:results});
    })
})

// Registration endpoint
/*app.post('/register', async (req, res) => {
    const { username, email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const insertQuery = 'INSERT INTO users (username, email, password) VALUES (?, ?, ?)';
    db.query(insertQuery, [username, email, hashedPassword], (err) => {
        if (err) {
            console.error('Error registering user:', err);
            return res.status(500).json({ error: 'Error registering user' });
        }
        res.redirect('/dashboard');
    });
});
*/
// Middleware to check API key
const checkApiKey = (req, res, next) => {
    const apiKey = req.headers['apikey']; // Ensure the header is 'apikey'
  
    if (!apiKey) {
      return res.status(401).json({ error: 'Unauthorized, API Key missing.' });
    }
  
    const checkApiKeyQuery = 'SELECT * FROM users WHERE api_key = ? AND api_key_expiry > NOW()';
    
    db.query(checkApiKeyQuery, [apiKey], (err, results) => {
      if (err || results.length === 0) {
        console.log('API key validation failed or expired');
        return res.status(401).json({ error: 'Unauthorized, Invalid or Expired API Key.' });
      }
      // Store user info if needed, for example in req.user
      req.user = results[0]; // Store the user who owns the API key
      next(); // Proceed to the next middleware or route
    });
  };
//API User registration endpoint
app.post('/register-api-user', async (req, res) => {
    const { username, email, password } = req.body;
    const hashedPassword = await bcrypt.hash(password, 10);
    const apiKey = crypto.randomBytes(20).toString('hex');//Generate the API key
    const expiryDate = new Date();
    expiryDate.setFullYear(expiryDate.getFullYear() + 1);// 1 year expiration
    const insertQuery = `INSERT INTO users (username, email, password, api_key, api_key_expiry, role) VALUES (?, ?, ?, ?, ?, 'api-user')`;
    db.query(insertQuery, [username, email, hashedPassword, apiKey, expiryDate], (err) => {
        if (err) {
            console.error('Error registering user:', err);
            return res.status(500).json({ error: 'Error registering user' });
        }
        res.json({
            message:'API user registered successfully',
            apiKey,
            expiryDate
        })
    });
});
//Endpoint for API user to get/fetch user details
/*app.get('/api/users', (req,res) => {
    //Authenticate  via the API key
    const apiKey = req.headers['apiKey'];
    const checkApiKeyQuery = 'SELECT * FROM users where api_key = ? AND api_key_expiry > NOW()';
    db.query(checkApiKeyQuery, [apiKey], (err,results) => {
        if(err || results.length === 0){
            return res.status(401).json(
                {
                    error:'Unauthorized'
                }
            );
        }
        const selectUsersQuery = 'SELECT * FROM users';
        db.query(selectUsersQuery, (err,users) => {
            if(err){
                return res.status(500).json(
                    {
                        error:'Error fetching users'
                    }
                );
            }
            res.json({users});
        })
    })
});
*/
// Fetch all users (protected by API key validation)
app.get('/api/users', checkApiKey, (req, res) => {
    const selectUsersQuery = 'SELECT * FROM users';
  
    db.query(selectUsersQuery, (err, users) => {
      if (err) {
        console.error('Error fetching users:', err);
        return res.status(500).json({ error: 'Internal Server Error' });
      }
      res.json({ users });
    });
  });
  //Endpoint for API user to fetch user details by email
  app.get('/api/users/:email', checkApiKey, (req, res) => {
    const userEmail = req.params.email;

    const selectUserByEmail = 'SELECT * FROM users WHERE email = ?';
    db.query(selectUserByEmail, [userEmail], (err, results) => {
        if (err) {
            console.error("Error executing query: ", err);
            return res.status(500).json({ error: 'Database query failed' });
        }

        if (results.length === 0) {
            return res.status(404).json({ error: 'User not found' });
        }

        res.json({
            user: results[0] // Return user data as JSON response
        });
    });
});

//Endpoint for API user to fetch user details by id
app.get('/api/users/:id', (req,res)=> {
    const userId = req.params.id;
    const selectUserQuery = 'SELECT * FROM users WHERE user_id = ?';
    db.query(selectUserQuery, [userId], (err, user)=>{
        if(err || user.length === 0){
            return res.status(404).json({
                error: 'User not found'
            })
        }
        res.json({
            user: user[0]
        })
    });
});

//Endpoint to display list of all recipes
app.get('/api/recipes', (req,res) => {
    const selectRecipesQuery = 'SELECT * FROM recipes';
    db.query(selectRecipesQuery, (err, recipes) => {
        if(err){
            return res.status(500).json({
                error: 'Error fetching recipes'
            })
        }
        res.json({recipes});
    })
})
//Endpoint to display recipe info by Id
app.get('/api/recipes/:id', (req,res)=> {
    const recipeId = req.params.id;
    const selectRecipeQuery = 'SELECT * FROM recipes WHERE recipe_id = ?';
    db.query(selectRecipeQuery, [recipeId], (err, recipe) => {
        if(err || recipe.length === 0){
            return res.status(404).json({
                error: 'Recipe not found'
            });
        }
        res.json({recipe: recipe[0]})
    });
})

//Endpoint to list recipes by a user
app.get('/api/recipes/user/:userId', (req,res) => {
    const userId = req.params.userId;

    const selectRecipesByUserQuery = 'SELECT * FROM recipes WHERE user_id = ?';
    db.query(selectRecipesByUserQuery, [userId], (err, recipes) => {
        if(err){
            return res.status(500).json({
                error: 'Error fetching recipes for this user'
            })
        };
        res.json({recipes});
    })
})
// Login endpoint
app.post('/login', (req, res) => {
    const { email, password } = req.body;
    const selectQuery = 'SELECT * FROM users WHERE email = ?';
    db.query(selectQuery, [email], async (err, results) => {
        if (err || results.length === 0) {
            return res.status(401).json({ error: 'Login failed' });
        }
        const user = results[0];
        const match = await bcrypt.compare(password, user.password);
        if (match) {
            req.session.userId = user.user_id;
            res.redirect('/dashboard')//Redirect to personal dashboard
        } else {
            res.status(401).json({ error: 'Login failed' });
        }
    });
});

// Recipe submission endpoint
app.post('/add-recipe', (req, res) => {
    if (!req.session.userId) {
        return res.status(401).json({ error: 'Please log in to add a recipe.' });
    }
    const { recipe_name, description, prep_time, cook_time, image_url, ingredients, instructions, category_id } = req.body;
    const insertQuery = `INSERT INTO recipes (user_id, recipe_name, preparation_time, cook_time, description, ingredients, instructions, image_url, category_id) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`;
    db.query(insertQuery, [req.session.userId, recipe_name, prep_time, cook_time, description, ingredients, instructions, image_url, category_id], (err, result) => {
        if (err) {
            console.error('Error inserting recipe:', err);
            return res.status(500).json({ error: 'Error inserting recipe' });
        }
        res.json({ message: 'Recipe submitted successfully!' });
    });
});
//POST route to update a recipe
app.post('/recipes/update/:id', isAuthenticated, (req,res)=>{
    const recipeId = req.params.id;
    const userId = req.session.userId;
    const {recipe_name, description, preparation_time, cook_time, image_url, ingredients, instructions} = req.body;

    const updateQuery = `UPDATE recipes SET recipe_name = ?, description = ?, preparation_time = ?, cook_time = ?, image_url = ?, ingredients = ?, instructions = ? WHERE recipe_id = ? AND user_id = ?`;
    db.query(updateQuery, [recipe_name, description, preparation_time, cook_time, image_url, ingredients,instructions, recipeId, userId], (err, result) => {
        if(err){
            console.error('Error updating recipe', err);
            return res.status(500).json({error: 'Error updating recipe'})
        }
        //Reload the user's recipes from the database
        const selectQuery = 'SELECT * FROM recipes WHERE user_id = ?';
        db.query(selectQuery, [userId], (err, results) => {
            if(err){
                console.error('Error fetching updated Recipes', err);
                return res.status(500).json({error: 'Error fetching updated Recipes'});
            }
            //Render the dashboard with the updated recipe list
            res.redirect('/dashboard');
        })
    })
})

// Route to fetch and display all recipes
app.get('/view-recipes', (req, res) => {
    const selectQuery = 'SELECT * FROM recipes';
    db.query(selectQuery, (err, results) => {
        if (err) {
            console.error('Error fetching recipes:', err);
            return res.status(500).json({ error: 'Error fetching recipes' });
        }
        res.render('recipes', {recipes:results});
    });
});
//Route eto handle logout
app.get('/logout', (req,res) => {
    req.session.destroy((err) => {
        if(err){
            console.log('Error ending session', err);
            return res.redirect('/dashboard');
        }
        res.clearCookie('connect.sid');//Clear the session cookie
        res.redirect('/login');//Redirect to the login page
    })
}) 
//Route to delete a recipe
app.delete('/recipes/delete/:id', isAuthenticated, (req,res)=> {
    const recipeId = req.params.id;
    const userId = req.session.userId;
    //Ensuring that a recipe belongs to the logged in user before deleting
    const deleteQuery = 'DELETE FROM recipes WHERE recipe_id = ? AND user_id = ?';
    db.query(deleteQuery, [recipeId, userId], (err, results) => {
        if(err){
            console.error('Error deleting recipe', err);
            return res.status(500).json({error: 'Error deleting recipe'});
        }
        res.json({
            message: 'Recipe deleted successfully'
        });
    })
});

// 404 handler for undefined routes
app.use((req, res) => {
    res.status(404).json({ error: '404 Not Found' });
});

// Start the server
app.listen(3000, () => {
    console.log('Server running at http://localhost:3000/');
});
