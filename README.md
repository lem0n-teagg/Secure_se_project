# Cyber Guardian Group 21

The HomeFix Home Services app connects customers with independent short-term contractors for a wide range of home maintenance tasks. Customers can post jobs such as tiling, plumbing, and other repairs. They can set a proposed price, and traders can choose to accept and complete the work.

Built with:

| Name                      | Version                                                
| ------------------------- | ----------------------------------------------------
| Svelte                    | 5.43.5
| Vite                      | 7.2.2
| TypeScript                | 5.9.3
| Carbon Components Svelte  | 0.92.0
| Carbon Icons Svelte       | 13.6.0
| Supabase JS               | 2.84.0
| svelte-i18n               | 4.0.1
| zxcvbn-ts Core            | 3.0.4
| Sass                      | 1.94.2

## Authors

| Name                         | Email                                                
| -------------------------    | ----------------------------------------------------
| Alexander Adityaprayoga Ryan | [a1869969@adelaide.edu.au](a1869969@adelaide.edu.au)
| Anshkumar Rameshbhai Vyas    | [a1937914@adelaide.edu.au](a1937914@adelaide.edu.au)
| Yihong Su                    | [a1948421@adelaide.edu.au](a1948421@adelaide.edu.au)
| Kirk Vincent Dychiao         | [a1956332@adelaide.edu.au](a1956332@adelaide.edu.au)

## Pre-setup
For secutiry reasons the file `.env.local` is not included in the git history. But for you assessors to be able to run it locally, this file is given separately in the zip file we submitted. Please put it inside the `frontend` folder to make it be able to run as intended.

Originally there should be a dedicated `backend` folder, but since we used another approach to avoid reinventing the wheel, this folder is never added to the repository, and `frontend` folder should be considered the actual root folder. To be able to run it locally, you need to have `npm` installed on your computer.

Some example accounts you could use and try out are provided in our group report, where you could use them. As they are stored in backend, they will work under your local deployment.

The README file under `frontend` is from template and not that useful. You should always refer to this copy of README.

#### WARNING
Remember to run `npm` inside the `frontend` folder. DO NOT RUN IT IN THE ROOT FOLDER OF THIS REPO

Remember to put the provided `.env.local` file inside designated folder. FORGETTING TO DO SO WILL CAUSE APP TO BEHAVE IMPROPERLY.

You can register your own accounts if you wish, and you will receive an email for verification. You cannot login before passing that verification. DO NOT ENTER ACTUAL DETAILS INTO USER PROFILE, AS I WILL BE ABLE TO SEE THEM.

## Setup
```bash
npm install -g npm
git clone https://github.com/Talos-1/cyber_guardian_group_21
cd cyber_guardian_group_21/frontend

# create `.env.local` in the top directory and enter your Supbase credentials.
# `.env.example` is provided as a template.
npm install
npm run dev
```
