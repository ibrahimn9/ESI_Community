import axios from "axios";

const baseUrl = "http://localhost:3001/api/contact";

const send = async ({ email, message }) => {
  const { data } = await axios.post(baseUrl, { email, message });
  return data;
};

const contactService = { send };

export default contactService;
