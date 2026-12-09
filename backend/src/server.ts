// the javascript extension matches the file that node loads after typescript compiles it
import { app } from './app.js';
import { type Request, type Response } from 'express';

const host = process.env['HOST'] ?? '127.0.0.1';
const port = Number(process.env['PORT'] ?? '3000');

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('port must be a whole number between 1 and 65535');
}

app.listen(port, host, () => {
  console.info(`server listening on http://${host}:${port}`);
});


//Import the db





//GET INFO FROM WEBPAGE
//const value = req.body(.specific)

//BASE API CALLS
app.get('/me', (req: Request, res: Response) => {
  //View your profile
  res.send('Hello World!');
});

app.put('/me', (req: Request, res: Response) => {
  //Update your profile
  res.send('Hello World!');
});

app.get('/users/:id', (req: Request, res: Response) => {
  //View a users profile
  const userId = req.params.id;
  res.send('Hello World!');
});

app.get('/matches', (req: Request, res: Response) => {
  //Find session
  res.send('Hello World!');
});

app.get('/friends', (req: Request, res: Response) => {
  //View your friends list
  res.send('Hello World!');
});

app.post('/friends-requests', (req: Request, res: Response) => {
  //Send a friend request
  res.send('Hello World!');
});

app.put('/friends-requests/:id', (req: Request, res: Response) => {
  //Accept or decline friend request.
  const friendId = req.params.id;
  res.send('Hello World!');
});

app.get('/home', (req: Request, res: Response) => {
  //View a session in general?
  res.send('Hello World!');
});

app.get('/events', (req: Request, res: Response) => {
  //Get all sessions
  res.send('Hello World!');
});

app.get('/events/:id', (req: Request, res: Response) => {
  //View a specific details of a session
  const eventId = req.params.id;
  res.send('Hello World!');
});

app.post('/events', (req: Request, res: Response) => {
  //Upload a session
  res.send('Hello World!');
});

app.post('/events/:id/participants', (req: Request, res: Response) => {
  //Join a session
  const eventId = req.params.id;
  res.send('Hello World!');
});

app.post('/events/:id/invitations', (req: Request, res: Response) => {
  //invite a friend to a session 
  const eventId = req.params.id;
  res.send('Hello World!');
});

app.put('/events-invitations/:id', (req: Request, res: Response) => {
  //accept or decline a session invite
  const eventId = req.params.id;
  res.send('Hello World!');
});

app.put('/events/:id/participants/:userid/attendance', (req: Request, res: Response) => {
  //NO IDEA
  const userId = req.params.userid;
  const eventId = req.params.id;
  res.send('Hello World!');
});

app.post('/gyms', (req: Request, res: Response) => {
  //Find nearby gyms
  res.send('Hello World!');
});


app.post('/gyms/:id', (req: Request, res: Response) => {
  //View a gyms info
  const locationId = req.params.id;
  res.send('Hello World!');
});
