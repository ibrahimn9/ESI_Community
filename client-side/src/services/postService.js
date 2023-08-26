import axios from "axios";

const baseUrl = "http://localhost:3001/api/post";

const getAll = async () => {
  const { data } = await axios.get(`${baseUrl}`);
  return data;
};

const getOne = async (id) => {
  return await axios.get(`${baseUrl}/${id}`);
};

const createPost = async (post, token) => {
  return axios.post(`${baseUrl}`, post, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};

const addComment = async (id, token, comment) => {
  return axios.put(`${baseUrl}/comment/${id}`, comment, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};

const addUp = async (postId, token) => {
  return axios.put(`${baseUrl}/up/${postId}`, null, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};

const addDown = async (postId, token) => {
  return axios.put(`${baseUrl}/down/${postId}`, null, {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
};

// one page of posts matching the text, best rated first
const search = async (q, page = 1, limit = 20) => {
  const { data } = await axios.get(`${baseUrl}/search`, {
    params: { q, page, limit },
  });
  return data;
};

const report = async (postId, token, reason = "") => {
  return axios.post(
    `${baseUrl}/${postId}/report`,
    { reason },
    { headers: { Authorization: `Bearer ${token}` } }
  );
};

export default {
  search,
  report,
  getAll,
  getOne,
  createPost,
  addComment,
  addUp,
  addDown,
};
