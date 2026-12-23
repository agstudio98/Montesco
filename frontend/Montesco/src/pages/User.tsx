/**
 * @fileoverview Página de Usuario (Autenticación).
 * Envuelve el formulario de Login/Registro con el estilo base de la aplicación.
 */

import React from 'react';
import { UserForm } from './User/Form';

/**
 * Clase User (Page).
 * Proporciona el margen superior necesario para la Navbar fija.
 */
export class User extends React.Component {
  render() {
    return (
      <main className="mx-auto min-h-screen w-full max-w-7xl px-4 pb-8 pt-24 sm:px-6 sm:pb-12 sm:pt-28 md:pt-32">
        {/* Componente inteligente de autenticación */}
        <UserForm />
      </main>
    );
  }
}
