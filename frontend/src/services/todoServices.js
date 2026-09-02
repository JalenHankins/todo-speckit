import apiClient from "./services.js";

const TodoServices = {
  getAll(listId) {
    return apiClient.get(`lists/${listId}/todos`);
  },

  create(listId, payload) {
    return apiClient.post(`lists/${listId}/todos`, payload);
  },

  update(id, payload) {
    return apiClient.put(`todos/${id}`, payload);
  },

  delete(id) {
    return apiClient.delete(`todos/${id}`);
  },
};

export default TodoServices;
