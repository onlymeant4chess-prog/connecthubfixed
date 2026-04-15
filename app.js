// ============================================================
// ConnectHub — app.js
// Firebase enabled version (WORKS ACROSS DEVICES)
// ============================================================

import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getDatabase, ref, set, get, update, onValue
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyBqi3TNIZ0xtEfcqw_PK8UkvcxjZii4c",
  authDomain: "connecthubfixed.firebaseapp.com",
  databaseURL: "https://connecthubfixed-default-rtdb.firebaseio.com",
  projectId: "connecthubfixed",
  storageBucket: "connecthubfixed.firebasestorage.app",
  messagingSenderId: "772386120719",
  appId: "1:772386120719:web:0880d666942586a92f7a",
  measurementId: "G-C5EMSE435X"
};

const firebaseApp = initializeApp(firebaseConfig);
const db = getDatabase(firebaseApp);

// database helpers
async function dbGet(path){
  const snap = await get(ref(db,path));
  return snap.exists() ? snap.val() : null;
}

async function dbSet(path,value){
  await set(ref(db,path),value);
}

async function dbUpdate(path,value){
  await update(ref(db,path),value);
}

function dbListen(path,callback){
  onValue(ref(db,path),snap=>{
    callback(snap.exists()?snap.val():null);
  });
}

// user helpers
async function getUser(uid){
  return await dbGet("users/"+uid);
}

async function saveUser(user){
  await dbSet("users/"+user.uid,user);
}

async function getAllUsers(){
  return (await dbGet("users")) || {};
}

function getLocalUid(){
  return localStorage.getItem("ch_current");
}

async function getCurrentUser(){
  const uid = getLocalUid();
  if(!uid) return null;
  return await getUser(uid);
}

// id generator
function generateUID(){
  const chars="ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let id="CH-";
  for(let i=0;i<6;i++){
    id+=chars[Math.floor(Math.random()*chars.length)];
  }
  return id;
}

// signup
async function handleSignup(){

  const firstName=document.getElementById("regFirstName").value.trim();
  const lastName=document.getElementById("regLastName").value.trim();
  const email=document.getElementById("regEmail").value.trim().toLowerCase();
  const username=document.getElementById("regUsername").value.trim().toLowerCase();
  const password=document.getElementById("regPassword").value;

  const users=await getAllUsers();

  for(const uid in users){

    const u=users[uid];

    if(u.email===email){
      alert("email exists");
      return;
    }

    if(u.username===username){
      alert("username exists");
      return;
    }
  }

  const uid=generateUID();

  const user={
    uid,
    firstName,
    lastName,
    email,
    username,
    password,
    friends:[],
    friendRequestsReceived:[],
    friendRequestsSent:[]
  };

  await saveUser(user);

  localStorage.setItem("ch_current",uid);

  bootApp();
}

// login
async function handleLogin(){

  const id=document.getElementById("loginIdentifier").value.toLowerCase();
  const password=document.getElementById("loginPassword").value;

  const users=await getAllUsers();

  let found=null;

  for(const uid in users){

    const u=users[uid];

    if(
      u.email===id ||
      u.username===id ||
      u.uid.toLowerCase()===id
    ){
      found=u;
      break;
    }
  }

  if(!found){
    alert("no user");
    return;
  }

  if(found.password!==password){
    alert("wrong password");
    return;
  }

  localStorage.setItem("ch_current",found.uid);

  bootApp();
}

// friend request
async function sendFriendRequest(){

  const input=document.getElementById("addFriendInput").value.trim().toLowerCase();

  const users=await getAllUsers();

  const me=await getCurrentUser();

  let target=null;

  for(const uid in users){

    const u=users[uid];

    if(
      u.email.toLowerCase()===input ||
      u.username.toLowerCase()===input ||
      u.uid.toLowerCase()===input
    ){
      target=u;
      break;
    }
  }

  if(!target){
    alert("no user identified");
    return;
  }

  if(target.uid===me.uid){
    alert("cannot add yourself");
    return;
  }

  me.friendRequestsSent.push({
    to:target.uid,
    ts:Date.now()
  });

  target.friendRequestsReceived.push({
    from:me.uid,
    ts:Date.now()
  });

  await saveUser(me);
  await saveUser(target);

  alert("request sent");
}

// accept request
async function acceptFriendRequest(uid){

  const users=await getAllUsers();

  const me=users[getLocalUid()];
  const other=users[uid];

  me.friends.push(uid);
  other.friends.push(me.uid);

  me.friendRequestsReceived=
    me.friendRequestsReceived.filter(r=>r.from!==uid);

  other.friendRequestsSent=
    other.friendRequestsSent.filter(r=>r.to!==me.uid);

  await saveUser(me);
  await saveUser(other);

  alert("friend added");
}

// app start
async function bootApp(){

  const user=await getCurrentUser();

  if(!user) return;

  document.getElementById("authScreen").style.display="none";
  document.getElementById("mainApp").style.display="block";
}

// init
document.addEventListener("DOMContentLoaded",()=>{

  if(localStorage.getItem("ch_current")){
    bootApp();
  }

});