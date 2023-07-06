import axios from "axios";

const baseUrl = "http://localhost:3001/api/admin";

// the admin token saved at login
const authHeader = () => {
  const loggedUser = JSON.parse(window.localStorage.getItem("loggedUser"));
  return { headers: { Authorization: `Bearer ${loggedUser?.token}` } };
};

const getAdmin = async () => {
  const { data } = await axios.get(`${baseUrl}`, authHeader());
  return data;
};

const sendReported = async (post, token) => {
  return axios.post(`${baseUrl}/addToPostsForCheck`, post, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};

const deletePost = async (postId) => {
  return axios.post(`${baseUrl}/deletePost`, postId, authHeader());
};

const deleteUser = async (user, token) => {
  return axios.post(`${baseUrl}/deleteAccount`, user, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};

const sendNotification = async (message, token) => {
  return axios.post(`${baseUrl}/sendNotification`, message, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};

const login = async (admin) => {
  return await axios.post(`${baseUrl}/loginAdmin`, admin);
};

export default {
  getAdmin,
  sendReported,
  deletePost,
  deleteUser,
  sendNotification,
  login,
};
