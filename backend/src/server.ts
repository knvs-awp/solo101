// the javascript extension matches the file that node loads after typescript compiles it
import { app } from './app.js';
import { type Request, type Response } from 'express';

// import { db } from './db'; //THIS NEEDS TO BE CHANGED TO THE LOCATION OF HOW DRIZZLE CONNECTS TO THE DB.
import {
  profiles, countrys, sports, friends, badges,
  badgeList, citys, location, sessionInfo, sessionPlayers
} from './db/schema.js';
import { eq } from 'drizzle-orm';
import { profile } from 'console';

const host = process.env['HOST'] ?? '127.0.0.1';
const port = Number(process.env['PORT'] ?? '3000');

if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error('port must be a whole number between 1 and 65535');
}

app.listen(port, host, () => {
  console.info(`server listening on http://${host}:${port}`);
});



//login verification
app.get('/me', (req: Request, res: Response) => {
  const userId = req.body() //needs to call the users id user id from frontend Auth0

  try {
    const [userInfo] = db.select().from(profiles).where(eq(profiles.id, userId)).limit(1)

    if (!userInfo) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.status(200).json(userInfo);
  }
  catch (error) {
    return res.status(500).json({ error: 'Internal server error' })
  }
});


app.put('/me', (req: Request, res: Response) => {
  const { ID, displayName, Bio, City, Points } = req.body() //get the user info from the frontend.
  //Info needed: id, display_name, bio, city, points
  try {
    const updateTime: string = new Date().toISOString();

    db.update(profiles).set({
      display_name: displayName,
      bio: Bio, city: City, updated_at: updateTime, points: Points
    }).where(eq(profiles.id, ID));

    return res.status(200).json();
  }
  catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});


app.get('/users/:id', (req: Request, res: Response) => {
  const userId = req.params.id;

  try {
    const [userInfo] = db.select().from(profiles).where(eq(profiles.id, String(userId))).limit(1);

    if (!userInfo) {
      return res.status(404).json({ error: 'User not found' });
    }

    return res.status(200).json(userInfo);
  }
  catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});


app.get('/matches', (req: Request, res: Response) => {
  try {
    const [matchInfo] = db.select().from(sessionInfo);
    return res.status(200).json(matchInfo);
  }
  catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});


app.get('/friends', (req: Request, res: Response) => {
  const userId = req.body() //needs to call the users id user id from frontend Auth0

  try {
    const friendsID = db.select({ id: friends.friendId }).from(friends).where(eq(profiles.id, String(userId)));

    var friendInfo: string[] = [];

    friendsID.array.forEach(id => {
      friendInfo.push(db.select().from(profiles).where(eq(profiles.id, String(id))));
    });

    return res.status(200).json(friendInfo);
  }
  catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});


app.post('/friends-requests', (req: Request, res: Response) => {
  //Send a friend request
  const userId = req.body() //needs to call the users id user id from frontend Auth0
  const friendId = req.body() //The friends ID from the frontend

  try {

    db.insert(friends).set({
      friendListId: userId + friendId, userId: userId, friendId: friendId, status: 'pending'
    });
    return res.status(200).json();
  }
  catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }

});



app.put('/friends-requests/:id', (req: Request, res: Response) => {
  //Accept or decline friend request.
  const friendRequestId = req.params.id;
  const friendResponse = req.body() // The response accept or decline

  try {
    db.update(friends).set({
      status: friendResponse
    }).where(eq(friends.friendListId, friendRequestId));
    return res.status(200).json();
  }
  catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});


app.get('/events', (req: Request, res: Response) => {
  //Get all sessions
  try {
    const sessionI = db.select().from(sessionInfo);
    return res.status(200).json(sessionI);
  }
  catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});


app.get('/events/:id', (req: Request, res: Response) => {
  //View a specific details of a session
  const sessionId = req.params.id

  try {
    const sessionI = db.select().from(sessionInfo).where(eq(sessionInfo.sessionId, String(sessionId))).limit(1);
    return res.status(200).json(sessionI);
  }
  catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});


app.post('/events', (req: Request, res: Response) => {
  const sessionInfo = req.body()

  try {
    db.insert(friends).set({
      sessionId: sessionInfo.id, locationId: sessionInfo.locationId,
      sessionName: sessionInfo.name, sessionBio: sessionInfo.bio, SportId: sessionInfo.sportId
    });
    return res.status(200).json();
  }
  catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/events/:id/participants', (req: Request, res: Response) => {
  //Join a session
  const eventId = req.params.id;
  const userId = req.body(); //Get user ID.
  try {
    db.insert(sessionPlayers).set({
      sessionPlayersId: eventId + userId, sessionId: eventId, playerId: userId, status: 'accepted'
    });
    return res.status(200).json();
  }
  catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});

app.post('/events/:id/invitations', (req: Request, res: Response) => {
  //invite a friend to a session 
  const eventId = req.params.id;
  const friendId = req.body(); //Get friend id
  try {
    db.insert(sessionPlayers).set({
      sessionPlayersId: eventId + friendId, sessionId: eventId, playerId: friendId, status: 'pending'
    });
    return res.status(200).json();
  }
  catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});


app.put('/events-invitations/:id', (req: Request, res: Response) => {
  //accept or decline a session invite
  const eventInviteId = req.params.id;
  const answer = req.body(); //accepted or declined

  try {
    db.update(sessionPlayers).set({
      status: answer
    }).where(eq(sessionPlayers.sessionPlayersId, eventInviteId));
    return res.status(200).json();
  }
  catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});


app.put('/events/:id/participants/:userid/attendance', (req: Request, res: Response) => {
  const userId = req.params.userid;
  const eventId = req.params.id;
  res.send('Hello World!');
});


app.post('/gyms', (req: Request, res: Response) => {
  const locationId = req.body() //get location id.
  try {
    const gyms = db.select({ id: location.locationId }).from(location).where(eq(location.locationType, 'Gym'));

    var gymInfo: string[] = [];

    gyms.array.forEach(id => {
      gymInfo.push(db.select().from(profiles).where(eq(profiles.id, String(id))));
    });

    return res.status(200).json(gymInfo);
  }
  catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});


app.post('/gyms/:id', (req: Request, res: Response) => {
  //View a gyms info
  const locationId = req.params.id;
  try {
    const gym = db.select().from(location).where(eq(location.locationId, locationId)).limit(1);
    return res.status(200).json(gym);
  }
  catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});








app.post('/events/:id/points', (req: Request, res: Response) => {
  const userId = req.body(); //user id
  const points = req.body();
  try {

    const oldPoints = db.select({ pts: profiles.points }).from(profiles).where(eq(profiles.id, userId)).limit(1);

    const newPoints = oldPoints + points;

    db.update(profiles).set({
      points: newPoints
    }).where(eq(profiles.id, userId));
    return res.status(200).json();
  }
  catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});


app.get('/me/points', (req: Request, res: Response) => {
  const userId = req.body();
  try {
    const points = db.select({ pts: profiles.points }).from(profiles).where(eq(profiles.id, userId)).limit(1);
    return res.status(200).json(points);
  }
  catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});


app.get('/me/badges', (req: Request, res: Response) => {
  const userId = req.body();

  try {
    const badgeIds = db.select({ badgeId: badgeList.badgeId }).from(badgeList).where(eq(badgeList.userId, userId));


    var badgeInfo: string[] = [];

    badgeIds.array.forEach(id => {
      badgeInfo.push(db.select().from(badges).where(eq(badges.badgeId, String(id))));
    });

    return res.status(200).json(badgeInfo);
  }
  catch (error) {
    return res.status(500).json({ error: 'Internal server error' });
  }
});