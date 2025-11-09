import axios from 'axios';

const API = process.env.REACT_APP_API_URL;

export const getAllProducts = () => {
  return axios.get(`${API}/api/products`);
};
