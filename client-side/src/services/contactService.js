import api from "./api";

const send = async ({ email, message }) => {
  const { data } = await api.post("/contact", { email, message });
  return data;
};

const contactService = { send };

export default contactService;
