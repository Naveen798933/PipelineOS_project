import { User } from '../models/User';

export class UserService {
  async getAllUsers() {
    // Return all users with basic info to populate assignment dropdowns
    return User.find({}, 'name email role');
  }
}
